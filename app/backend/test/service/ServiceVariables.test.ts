import assert from "node:assert";
import { describe, it } from "node:test";
import SecretVariables from "../../src/service/SecretVariables";
import ServiceVariables from "../../src/service/ServiceVariables";

describe("ServiceVariables", function () {
  const secrets = new SecretVariables([]);

  it("keeps the settings with their values", function () {
    const variables = new ServiceVariables(["FORGEJO_ASK_MODE"], { FORGEJO_ASK_MODE: "diff" }, secrets);

    assert.deepStrictEqual([...variables.settings], [["FORGEJO_ASK_MODE", "diff"]]);
  });

  it("names a secret without its value", function () {
    const variables = new ServiceVariables(["FORGEJO_ASK_SECRET"], { FORGEJO_ASK_SECRET: "s3cret" }, secrets);

    assert.deepStrictEqual(variables.secretOptions, ["--secret", "forgejo-ask-FORGEJO_ASK_SECRET,type=env,target=FORGEJO_ASK_SECRET"]);
  });

  it("puts no secret among the settings", function () {
    const variables = new ServiceVariables(["FORGEJO_ASK_SECRET"], { FORGEJO_ASK_SECRET: "s3cret" }, secrets);

    assert.strictEqual(variables.settings.size, 0);
  });

  it("leaves out an empty secret, which podman has none for", function () {
    const variables = new ServiceVariables(["FORGEJO_ASK_FORGEJO_TOKEN"], { FORGEJO_ASK_FORGEJO_TOKEN: "" }, secrets);

    assert.deepStrictEqual(variables.secretOptions, []);
  });
});
