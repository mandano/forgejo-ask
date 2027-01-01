import assert from "node:assert";
import { describe, it } from "node:test";
import SigningKeys from "../../src/sign/SigningKeys";

describe("SigningKeys", function () {
  const envFile = "ANTHROPIC_API_KEY=model\nWEB_EXT_API_KEY=file-key\nWEB_EXT_API_SECRET=file-secret\n";

  it("takes only the two signing keys from the file", function () {
    const keys = new SigningKeys({}, envFile).run();

    assert.deepStrictEqual(keys, { WEB_EXT_API_KEY: "file-key", WEB_EXT_API_SECRET: "file-secret" });
  });

  it("prefers the environment", function () {
    const keys = new SigningKeys({ WEB_EXT_API_KEY: "env-key" }, envFile).run();

    assert.strictEqual(keys.WEB_EXT_API_KEY, "env-key");
  });

  it("names the key that is missing", function () {
    const keys = new SigningKeys({ WEB_EXT_API_KEY: "env-key" }, "WEB_EXT_API_SECRET=\n");

    assert.throws(function () {
      keys.run();
    }, /^Error: WEB_EXT_API_SECRET must be set/);
  });
});
