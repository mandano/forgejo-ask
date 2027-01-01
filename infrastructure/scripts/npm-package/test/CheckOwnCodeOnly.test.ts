import assert from "node:assert";
import { describe, it } from "node:test";
import CheckOwnCodeOnly from "../src/CheckOwnCodeOnly";

describe("CheckOwnCodeOnly", function () {
  const checkOwnCodeOnly = new CheckOwnCodeOnly();

  it("accepts a bundle of our own sources", function () {
    assert.doesNotThrow(() => checkOwnCodeOnly.run("main.mjs", 'import OpenAI from "openai";\n// src/main.ts\nrun();\n'));
  });

  it("refuses a bundle with an npm package's code", function () {
    const bundle = "// src/main.ts\n// ../../node_modules/@anthropic-ai/claude-agent-sdk/sdk.mjs\n";

    assert.throws(() => checkOwnCodeOnly.run("main.mjs", bundle), /contains code of an npm package.*claude-agent-sdk/);
  });

  it("refuses a bundle that doesn't name its sources", function () {
    assert.throws(() => checkOwnCodeOnly.run("main.mjs", "run();"), /can't be checked/);
  });
});
