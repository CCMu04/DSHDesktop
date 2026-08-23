import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PLUGIN_PREFIX = "dsh-desktop-";
const PLUGIN_VERSION = "1.0.0";
const README_HEADINGS = [
  "## 目录",
  "## 1. 架构总览",
  "## 2. 与官方 DSH 的集成方式",
  "## 3. 宿主 API 契约",
  "## 4. 安全模型",
  "## 5. 客户端行为契约",
  "## 6. 解析 / 渲染契约",
  "## 7. 已知缺陷与风险",
  "## 8. 已修复缺陷",
  "## 9. 加固建议",
  "## 10. 维护与升级检查清单",
];
const FORBIDDEN_CLIENT_PATTERNS = [
  { pattern: /\[class(?:\*|\$|\^)=/u, label: "CSS-module hash selector" },
  { pattern: /\[data-phase(?:\]|=)/u, label: "official data-phase DOM hook" },
  { pattern: /!important/u, label: "!important override" },
  {
    pattern: /\.openPath\s*=\s*(?:async\s*)?(?:\(|function|[A-Za-z_$])/u,
    label: "workspaces.openPath replacement",
  },
  {
    pattern: /localStorage\s*\.\s*(?:setItem|getItem|removeItem|clear)\s*\(/u,
    label: "localStorage persistence",
  },
];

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
  const clientPath = path.join(pluginDirectory, "lib", "client.js");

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

  if (existsSync(readmePath)) {
    const source = readFileSync(readmePath, "utf8");
    const headings = source
      .split(/\r?\n/u)
      .filter((line) => /^## (?:目录|\d+\.)/u.test(line));
    if (JSON.stringify(headings) !== JSON.stringify(README_HEADINGS)) {
      violations.push({
        plugin: pluginName,
        rule: "README.md must use the fixed 10-section template headings",
      });
    }
  }

  if (existsSync(clientPath)) {
    const source = readFileSync(clientPath, "utf8");
    for (const { pattern, label } of FORBIDDEN_CLIENT_PATTERNS) {
      if (pattern.test(source)) {
        violations.push({
          plugin: pluginName,
          rule: `lib/client.js must not contain ${label}`,
        });
      }
    }
  }

  for (const sourcePath of [hostPath, clientPath]) {
    if (!existsSync(sourcePath)) continue;
    const source = readFileSync(sourcePath, "utf8");
    const lineCount = source.split(/\r?\n/u).length;
    const regionCount = source.match(/^\s*\/\/#region\b/gmu)?.length ?? 0;
    if (lineCount > 600 && regionCount < 2) {
      violations.push({
        plugin: pluginName,
        rule: `${path.relative(pluginDirectory, sourcePath)} exceeds 600 lines and needs logical regions or a physical split`,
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
      (entry) =>
        entry.isDirectory() &&
        entry.name.startsWith(PLUGIN_PREFIX) &&
        existsSync(path.join(pluginsRoot, entry.name, "package.json")),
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

  const violations = directories.flatMap(validatePluginDirectory);
  // Tests belong to the source repository, not the distributable resources
  // directory. Enforce them only when validating a real project root.
  if (existsSync(path.join(repositoryRoot, "package.json"))) {
    const testRoot = path.join(repositoryRoot, "test");
    for (const directory of directories) {
      const pluginName = path.basename(directory);
      const suffix = pluginName.slice(PLUGIN_PREFIX.length);
      let manifest;
      try {
        manifest = JSON.parse(
          readFileSync(path.join(directory, "package.json"), "utf8"),
        );
      } catch {
        continue;
      }
      const hostFile = path.join(directory, "lib", "index.js");
      const hostSource = existsSync(hostFile)
        ? readFileSync(hostFile, "utf8")
        : "";
      const combinedTest = path.join(testRoot, `desktop-${suffix}.test.mjs`);
      if (
        manifest.dsh?.client !== undefined &&
        !existsSync(combinedTest) &&
        !existsSync(path.join(testRoot, `desktop-${suffix}-client.test.mjs`))
      ) {
        violations.push({
          plugin: pluginName,
          rule: `client test must exist for desktop-${suffix}`,
        });
      }
      if (
        hostSource.includes("webServer") &&
        !existsSync(combinedTest) &&
        !existsSync(path.join(testRoot, `desktop-${suffix}-config.test.mjs`))
      ) {
        violations.push({
          plugin: pluginName,
          rule: `host config test must exist for desktop-${suffix}`,
        });
      }
    }
  }

  return { pluginCount: directories.length, violations };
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
