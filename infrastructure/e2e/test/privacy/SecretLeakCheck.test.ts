import assert from "node:assert";
import { describe, it } from "node:test";
import SecretLeakCheck from "../../src/privacy/SecretLeakCheck";

describe("SecretLeakCheck", function () {
  const check = new SecretLeakCheck("s3cr3t-value");

  it("finds the secret in a recorded header", function () {
    const leaks = check.leaks([{ headers: { authorization: "Bearer s3cr3t-value" } }]);

    assert.strictEqual(leaks, true);
  });

  it("finds the secret inside a recorded body", function () {
    const leaks = check.leaks([{ body: { messages: [{ content: "the secret is s3cr3t-value" }] } }]);

    assert.strictEqual(leaks, true);
  });

  it("doesn't flag data without the secret", function () {
    const leaks = check.leaks([{ headers: { "x-api-key": "e2e-dummy-key" }, body: { model: "claude-test" } }]);

    assert.strictEqual(leaks, false);
  });

  it("doesn't flag nothing", function () {
    const leaks = check.leaks(undefined);

    assert.strictEqual(leaks, false);
  });
});
