import assert from "node:assert";
import { describe, it } from "node:test";
import GmTrustInitScript from "../../src/browser/GmTrustInitScript";
import RunInitScript from "./RunInitScript";

describe("GmTrustInitScript", function () {
  const trustScript = new GmTrustInitScript();
  const runInitScript = new RunInitScript();
  const origin = "http://127.0.0.1:3100";

  it("stores the Forgejo origin as the userscript does", function () {
    const result = runInitScript.run(trustScript.source(origin), `${origin}/e2e/demo/pulls/1/files`);

    assert.deepStrictEqual(result.stored, { "__gm:trustedOrigins": JSON.stringify(JSON.stringify([origin])) });
  });

  it("stores nothing on another origin", function () {
    const result = runInitScript.run(trustScript.source(origin), "http://127.0.0.1:8788/v1/cache");

    assert.deepStrictEqual(result.stored, {});
  });
});
