import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("each backend output chunk is appended and logged exactly once", () => {
  const source = readFileSync(new URL("../main.mjs", import.meta.url), "utf8");
  const start = source.indexOf("function startBackend(");
  const end = source.indexOf("\nfunction isBackendUrl(", start);

  assert.notEqual(start, -1);
  assert.notEqual(end, -1);

  const startBackend = source.slice(start, end);
  assert.match(
    startBackend,
    /backendProcess\.stdout\.on\('data', appendBackendOutput\)/,
  );
  assert.match(
    startBackend,
    /backendProcess\.stderr\.on\('data', appendBackendOutput\)/,
  );
  assert.doesNotMatch(startBackend, /logStream\.write\(/);

  const appendStart = source.indexOf("function appendBackendOutput(");
  const appendEnd = source.indexOf("\nfunction reservePort(", appendStart);
  const appendBackendOutput = source.slice(appendStart, appendEnd);
  assert.match(appendBackendOutput, /recentBackendOutput\s*=/);
  assert.equal(
    (appendBackendOutput.match(/logStream\?*\.write\(/g) ?? []).length,
    1,
  );
});
