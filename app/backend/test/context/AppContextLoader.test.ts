import assert from "node:assert";
import { describe, it } from "node:test";
import AppContext from "../../src/context/AppContext";
import AppContextLoader from "../../src/context/AppContextLoader";
import CommandRunner from "../secrets/CommandRunner";
import CreateAppRuntime from "./CreateAppRuntime";

describe("AppContextLoader", function () {
  const secret = "0123456789abcdef0123";
  const notStarted = new CommandRunner({ started: false });
  const local = {
    id: "local",
    provider: "openai-compatible",
    model: "qwen3-coder",
    baseUrl: "http://localhost:11434/v1",
    keyEnv: null,
    retention: "local, nothing leaves this machine",
  };

  it("loads the context from the environment", async function () {
    const env = { FORGEJO_ASK_SECRET: secret, FORGEJO_ASK_ALLOWED_ORIGIN: "http://localhost:3000", FORGEJO_ASK_KEYRING: "off" };
    const runtime = new CreateAppRuntime().run({ env });
    const loader = new AppContextLoader(runtime, notStarted);

    const context = await loader.load();

    assert.ok(context instanceof AppContext);
  });

  it("refuses an environment without the shared secret", async function () {
    const env = { FORGEJO_ASK_ALLOWED_ORIGIN: "http://localhost:3000", FORGEJO_ASK_KEYRING: "off" };
    const runtime = new CreateAppRuntime().run({ env });
    const loader = new AppContextLoader(runtime, notStarted);

    await assert.rejects(loader.load(), /FORGEJO_ASK_SECRET must be set/);
  });

  it("refuses an enabled mode that no model can answer in", async function () {
    const env = {
      FORGEJO_ASK_SECRET: secret,
      FORGEJO_ASK_ALLOWED_ORIGIN: "http://localhost:3000",
      FORGEJO_ASK_KEYRING: "off",
      FORGEJO_ASK_MODELS: JSON.stringify([local]),
      FORGEJO_ASK_MODES: "diff,checkout",
      FORGEJO_ASK_MODE: "diff",
    };
    const runtime = new CreateAppRuntime().run({ env });
    const loader = new AppContextLoader(runtime, notStarted);

    await assert.rejects(loader.load(), /lists checkout, but no model/);
  });

  it("writes a secret found in the keyring into the environment", async function () {
    const env: Record<string, string | undefined> = { FORGEJO_ASK_ALLOWED_ORIGIN: "http://localhost:3000", FORGEJO_ASK_KEYRING: "on" };
    const runtime = new CreateAppRuntime().run({ env });
    const keyring = new CommandRunner({ started: true, exitCode: 0, stdout: `${secret}\n` });
    const loader = new AppContextLoader(runtime, keyring);

    await loader.load();

    assert.strictEqual(env.FORGEJO_ASK_SECRET, secret);
  });
});
