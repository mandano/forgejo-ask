import assert from "node:assert";
import { describe, it } from "node:test";
import BackendEnvironment from "../../src/backend/BackendEnvironment";
import CreateBackendSettings from "./CreateBackendSettings";

describe("BackendEnvironment", function () {
  const environment = new BackendEnvironment();
  const settings = new CreateBackendSettings().run();

  it("points the backend at the fake Messages API with a dummy key", function () {
    const env = environment.build(settings, "/usr/bin");

    assert.deepStrictEqual([env.ANTHROPIC_BASE_URL, env.ANTHROPIC_API_KEY], ["http://127.0.0.1:3101", "e2e-dummy-key"]);
  });

  it("turns the keyring off, so no secret of yours is read", function () {
    const env = environment.build(settings, "/usr/bin");

    assert.strictEqual(env.FORGEJO_ASK_KEYRING, "off");
  });

  it("allows the diff and checkout modes, with diff as the default", function () {
    const env = environment.build(settings, "/usr/bin");

    assert.deepStrictEqual([env.FORGEJO_ASK_MODES, env.FORGEJO_ASK_MODE], ["diff,checkout", "diff"]);
  });

  it("passes the run's port, secret, origin and data folder", function () {
    const env = environment.build(settings, "/usr/bin");

    assert.deepStrictEqual(
      [env.FORGEJO_ASK_PORT, env.FORGEJO_ASK_SECRET, env.FORGEJO_ASK_ALLOWED_ORIGIN, env.FORGEJO_ASK_DATA_DIR, env.HOME],
      ["8788", "run-secret", "http://127.0.0.1:3100", "/scratch/backend", "/scratch/backend"],
    );
  });

  it("takes nothing else from the parent environment but PATH", function () {
    const env = environment.build(settings, "/usr/bin");
    const keys = Object.keys(env);

    assert.deepStrictEqual(keys.filter((key) => !key.startsWith("FORGEJO_ASK_") && !key.startsWith("ANTHROPIC_")), ["PATH", "HOME"]);
  });
});
