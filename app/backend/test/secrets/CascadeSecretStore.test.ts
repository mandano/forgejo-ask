import assert from "node:assert";
import { describe, it } from "node:test";
import CascadeSecretStore from "../../src/secrets/CascadeSecretStore";
import SecretStore from "./SecretStore";

describe("CascadeSecretStore", function () {
  it("returns the secret of the first store that has it", async function () {
    const first = new SecretStore({ ANTHROPIC_API_KEY: "from-kwallet" });
    const second = new SecretStore({ ANTHROPIC_API_KEY: "from-secret-service" });

    const value = await new CascadeSecretStore([first, second]).lookup("ANTHROPIC_API_KEY");

    assert.strictEqual(value, "from-kwallet");
  });

  it("doesn't ask later stores once a secret is found", async function () {
    const second = new SecretStore();

    await new CascadeSecretStore([new SecretStore({ ANTHROPIC_API_KEY: "a" }), second]).lookup("ANTHROPIC_API_KEY");

    assert.deepStrictEqual(second.lookups, []);
  });

  it("asks the next store when the first has nothing", async function () {
    const second = new SecretStore({ ANTHROPIC_API_KEY: "from-secret-service" });

    const value = await new CascadeSecretStore([new SecretStore(), second]).lookup("ANTHROPIC_API_KEY");

    assert.strictEqual(value, "from-secret-service");
  });

  it("finds nothing when no store has the secret", async function () {
    const value = await new CascadeSecretStore([new SecretStore(), new SecretStore()]).lookup("ANTHROPIC_API_KEY");

    assert.strictEqual(value, undefined);
  });
});
