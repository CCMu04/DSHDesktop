import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  insertedPatchRows,
  scriptPath,
  validatePluginDirectory,
  validateRepository,
} from "../scripts/check-plugin-contracts.mjs";

function createPlugin(repositoryRoot, name = "dsh-desktop-example") {
  const directory = path.join(repositoryRoot, "plugins", name);
  mkdirSync(path.join(directory, "lib"), { recursive: true });
  writeFileSync(
    path.join(directory, "README.md"),
    `# ${name}\n\n## 目录\n\n## 1. 架构总览\n\n## 2. 与官方 DSH 的集成方式\n\n## 3. 宿主 API 契约\n\n## 4. 安全模型\n\n## 5. 客户端行为契约\n\n## 6. 解析 / 渲染契约\n\n## 7. 已知缺陷与风险\n\n## 8. 已修复缺陷\n\n## 9. 加固建议\n\n## 10. 维护与升级检查清单\n`,
  );
  writeFileSync(path.join(directory, "lib", "index.js"), "export {}\n");
  writeFileSync(path.join(directory, "lib", "client.js"), "export {}\n");
  writeFileSync(
    path.join(directory, "cordis.patch.yml"),
    `- insert:\n    - id: ${name}\n      name: ${name}\n`,
  );
  writeFileSync(
    path.join(directory, "package.json"),
    `${JSON.stringify(
      {
        name,
        private: true,
        version: "1.0.0",
        type: "module",
        main: "./lib/index.js",
        exports: {
          ".": "./lib/index.js",
          "./client": "./lib/client.js",
          "./cordis.patch.yml": "./cordis.patch.yml",
          "./package.json": "./package.json",
        },
        dsh: {
          bundle: { patch: "./cordis.patch.yml" },
          client: { platform: "web", inject: [] },
        },
      },
      null,
      2,
    )}\n`,
  );
  mkdirSync(path.join(repositoryRoot, "test"), { recursive: true });
  writeFileSync(
    path.join(repositoryRoot, "test", "desktop-example-client.test.mjs"),
    "export {}\n",
  );
  return directory;
}

test("the current repository satisfies every plugin contract", () => {
  const repositoryRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
  );
  const result = validateRepository(repositoryRoot);

  assert.equal(result.pluginCount, 9);
  assert.deepEqual(result.violations, []);
});

test("patch parsing considers only rows inside insert blocks", () => {
  assert.deepEqual(
    insertedPatchRows(`
- id: official
  name: official-package
- insert:
    - id: dsh-desktop-example
      name: dsh-desktop-example
`),
    [{ id: "dsh-desktop-example", name: "dsh-desktop-example" }],
  );
});

test("validation reports the plugin and each exact violated rule", (t) => {
  const repositoryRoot = mkdtempSync(
    path.join(os.tmpdir(), "dsh-plugin-contracts-"),
  );
  t.after(() => rmSync(repositoryRoot, { recursive: true, force: true }));
  const directory = createPlugin(repositoryRoot);

  const invalidManifest = {
    name: "wrong-name",
    private: true,
    version: "2.0.0",
    type: "commonjs",
    main: "./wrong.js",
    exports: {},
    dsh: { bundle: { patch: "./wrong.yml" }, client: { platform: "desktop" } },
  };
  writeFileSync(
    path.join(directory, "package.json"),
    JSON.stringify(invalidManifest),
  );
  rmSync(path.join(directory, "README.md"));
  rmSync(path.join(directory, "lib", "client.js"));

  const violations = validatePluginDirectory(directory);
  assert.ok(
    violations.every((violation) => violation.plugin === "dsh-desktop-example"),
  );
  assert.ok(
    violations.some((violation) => violation.rule === "README.md must exist"),
  );
  assert.ok(
    violations.some((violation) =>
      violation.rule.startsWith("package.name must be"),
    ),
  );
  assert.ok(
    violations.some((violation) =>
      violation.rule.startsWith("package.version must be"),
    ),
  );
  assert.ok(
    violations.some(
      (violation) => violation.rule === "lib/client.js must exist",
    ),
  );
});

test("the CLI is concise on success and exits non-zero on failure", (t) => {
  const validRoot = mkdtempSync(path.join(os.tmpdir(), "dsh-plugin-valid-"));
  const invalidRoot = mkdtempSync(
    path.join(os.tmpdir(), "dsh-plugin-invalid-"),
  );
  t.after(() => rmSync(validRoot, { recursive: true, force: true }));
  t.after(() => rmSync(invalidRoot, { recursive: true, force: true }));
  createPlugin(validRoot);
  const invalidDirectory = createPlugin(invalidRoot);
  rmSync(path.join(invalidDirectory, "README.md"));

  const valid = spawnSync(process.execPath, [scriptPath, validRoot], {
    encoding: "utf8",
  });
  assert.equal(valid.status, 0);
  assert.equal(valid.stderr, "");
  assert.match(valid.stdout, /^Plugin contracts OK \(1 plugins\)\./);

  const invalid = spawnSync(process.execPath, [scriptPath, invalidRoot], {
    encoding: "utf8",
  });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /dsh-desktop-example: README\.md must exist/);
});
