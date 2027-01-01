import assert from "node:assert";
import { describe, it } from "node:test";
import SecretVariables from "../../src/service/SecretVariables";

describe("SecretVariables", function () {
  const secrets = new SecretVariables(["FORGEJO_ASK_LOCAL_KEY", "MISTRAL_KEY"]);

  for (const name of ["FORGEJO_ASK_SECRET", "FORGEJO_ASK_FORGEJO_TOKEN", "MISTRAL_KEY", "FORGEJO_ASK_LOCAL_KEY", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN"]) {
    it(`counts ${name} as a secret`, function () {
      assert.strictEqual(secrets.includes(name), true);
    });
  }

  for (const name of ["FORGEJO_ASK_ALLOWED_ORIGIN", "ANTHROPIC_BASE_URL"]) {
    it(`counts ${name} as a setting`, function () {
      assert.strictEqual(secrets.includes(name), false);
    });
  }

  it("fills the variable from the podman secret named after it", function () {
    const options = secrets.options("MISTRAL_KEY");

    assert.deepStrictEqual(options, ["--secret", "forgejo-ask-MISTRAL_KEY,type=env,target=MISTRAL_KEY"]);
  });
});
