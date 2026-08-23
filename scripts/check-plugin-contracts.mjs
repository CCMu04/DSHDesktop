import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PLUGIN_PREFIX = "dsh-desktop-";
const PLUGIN_VERSION = "1.0.0";

function unquoteYamlScalar(value) {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function insertedPatchRows(source) {
  const rows = [];
  const lines = source.split(/\r?\n/);
  let insertIndent = null;
  let pendingRow = null;

  for (const line of lines) {
    const insert = /^(\s*)-\s+insert\s*:\s*(?:#.*)?$/.exec(line);
    if (insert !== null) {
      insertIndent = insert[1].length;
      pendingRow = null;
      continue;
    }

    if (insertIndent === null || /^\s*(?:#.*)?$/.test(line)) continue;

    const indentation = /^\s*/.exec(line)[0].length;
    if (indentation <= insertIndent) {
      insertIndent = null;
      pendingRow = null;
      continue;
    }

    const id = /^\s*-\s+id\s*:\s*(.+?)\s*$/.exec(line);
    if (id !== null) {
      pendingRow = { id: unquoteYamlScalar(id[1]), name: undefined };
      rows.push(pendingRow);
      continue;
    }

    const name = /^\s+name\s*:\s*(.+?)\s*$/.exec(line);
    if (name !== null && pendingRow !== null) {
      pendingRow.name = unquoteYamlScalar(name[1]);
    }
  }

  return rows;
}

function requiredFile(violations, pluginName, pluginDirectory, relativePath) {
  if (!existsSync(path.join(pluginDirectory, relativePath))) {
    violations.push({ plugin: pluginName, rule: `${relativePath} must exist` });
  }
}

function requireManifestValue(violations, pluginName, actual, expected, field) {
  if (actual !== expected) {
    violations.push({
      plugin: pluginName,
      rule: `${field} must be ${JSON.stringify(expected)} (found ${JSON.stringify(actual)})`,
    });
  }
}

export function validatePluginDirectory(pluginDirectory) {
  const pluginName = path.basename(pluginDirectory);
  const violations = [];
  const manifestPath = path.join(pluginDirectory, "package.json");
  const readmePath = path.join(pluginDirectory, "README.md");
  const patchPath = path.join(pluginDirectory, "cordis.patch.yml");
  const hostPath = path.join(pluginDirectory, "lib", "index.js");

  requiredFile(violations, pluginName, pluginDirectory, "package.json");
  requiredFile(violations, pluginName, pluginDirectory, "README.md");
  requiredFile(violations, pluginName, pluginDirectory, "cordis.patch.yml");
  requiredFile(violations, pluginName, pluginDirectory, "lib/index.js");

  let manifest;
  if (existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    } catch (error) {
      violations.push({
        plugin: pluginName,
        rule: `package.json must contain valid JSON (${error.message})`,
      });
    }
  }

  if (manifest !== undefined) {
    requireManifestValue(
      violations,
      pluginName,
      manifest.name,
      pluginName,
      "package.name",
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.version,
      PLUGIN_VERSION,
      "package.version",
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.private,
      true,
      "package.private",
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.type,
      "module",
      "package.type",
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.main,
      "./lib/index.js",
      "package.main",
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.exports?.["."],
      "./lib/index.js",
      'package.exports["."]',
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.exports?.["./cordis.patch.yml"],
      "./cordis.patch.yml",
      'package.exports["./cordis.patch.yml"]',
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.exports?.["./package.json"],
      "./package.json",
      'package.exports["./package.json"]',
    );
    requireManifestValue(
      violations,
      pluginName,
      manifest.dsh?.bundle?.patch,
      "./cordis.patch.yml",
      "package.dsh.bundle.patch",
    );

    const declaresClient = manifest.dsh?.client !== undefined;
    const clientExport = manifest.exports?.["./client"];
    if (declaresClient) {
      requireManifestValue(
        violations,
        pluginName,
        manifest.dsh.client?.platform,
        "web",
        "package.dsh.client.platform",
      );
      requireManifestValue(
        violations,
        pluginName,
        clientExport,
        "./lib/client.js",
        'package.exports["./client"]',
      );
      requiredFile(violations, pluginName, pluginDirectory, "lib/client.js");
    } else if (clientExport !== undefined) {
      violations.push({
        plugin: pluginName,
        rule: 'package.exports["./client"] requires package.dsh.client',
      });
    }
  }

  if (existsSync(patchPath)) {
    const rows = insertedPatchRows(readFileSync(patchPath, "utf8"));
    if (
      rows.some((row) => row.id === pluginName && row.name === pluginName) ===
      false
    ) {
      violations.push({
        plugin: pluginName,
        rule: `cordis.patch.yml insert must contain id and name both equal to ${JSON.stringify(pluginName)}`,
      });
    }
  }

  // Keep the paths referenced above explicit even when a manifest cannot be
  // parsed; it makes the applicable host/client exceptions data-driven.
  void readmePath;
  void hostPath;

  return violations;
}

export function pluginDirectories(repositoryRoot) {
  const pluginsRoot = path.join(repositoryRoot, "plugins");
  if (!existsSync(pluginsRoot) || !statSync(pluginsRoot).isDirectory())
    return [];
  return readdirSync(pluginsRoot, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && entry.name.startsWith(PLUGIN_PREFIX),
    )
    .map((entry) => path.join(pluginsRoot, entry.name))
    .sort((left, right) => left.localeCompare(right));
}

export function validateRepository(repositoryRoot) {
  const directories = pluginDirectories(repositoryRoot);
  if (directories.length === 0) {
    return {
      pluginCount: 0,
      violations: [
        {
          plugin: "plugins",
          rule: `no ${PLUGIN_PREFIX}* plugin directories found`,
        },
      ],
    };
  }

  return {
    pluginCount: directories.length,
    violations: directories.flatMap(validatePluginDirectory),
  };
}

export function runPluginContractCheck(repositoryRoot, output = console) {
  const result = validateRepository(repositoryRoot);
  if (result.violations.length > 0) {
    for (const violation of result.violations) {
      output.error(`${violation.plugin}: ${violation.rule}`);
    }
    return false;
  }

  output.log(`Plugin contracts OK (${result.pluginCount} plugins).`);
  return true;
}

const invokedPath = process.argv[1];
if (
  invokedPath !== undefined &&
  pathToFileURL(path.resolve(invokedPath)).href === import.meta.url
) {
  const repositoryRoot = path.resolve(process.argv[2] ?? process.cwd());
  if (!runPluginContractCheck(repositoryRoot)) process.exitCode = 1;
}

export const scriptPath = fileURLToPath(import.meta.url);
