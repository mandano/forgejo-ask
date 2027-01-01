import assert from "node:assert";
import { describe, it } from "node:test";
import EmptySecretStore from "../../src/secrets/EmptySecretStore";

describe("EmptySecretStore", function () {
  it("finds no secret", async function () {
    const value = await new EmptySecretStore().lookup();

    assert.strictEqual(value, undefined);
  });
});
