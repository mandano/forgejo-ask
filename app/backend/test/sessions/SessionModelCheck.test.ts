import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import SessionModelCheck from "../../src/sessions/SessionModelCheck";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionRecord from "./CreateSessionRecord";
import CreateSessionRegistry from "./CreateSessionRegistry";

describe("SessionModelCheck", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const sessionId = CreateSessionRecord.SESSION_ID;

  afterEach(async function () {
    await temp.remove();
  });

  /** A check whose registry holds one checkout session with `model`; the backend defaults are `checkout` and `opus`. */
  async function createCheck(model: string | undefined): Promise<SessionModelCheck> {
    const registry = new CreateSessionRegistry().run(await temp.run());
    await registry.save(new CreateSessionRecord().run({ model }));
    return new SessionModelCheck(registry, "checkout", "opus");
  }

  it("accepts a follow-up with its session's model", async function () {
    const check = await createCheck("sonnet");

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, mode: "checkout", model: "sonnet" })), undefined);
  });

  it("refuses a follow-up with another model", async function () {
    const check = await createCheck("sonnet");

    const mismatch = await check.mismatch(createRequest.run({ sessionId, mode: "checkout", model: "opus" }));

    assert.strictEqual(mismatch, "model opus doesn't match the session's model sonnet; a thread keeps its model");
  });

  it("accepts any model for a session record from before models could be chosen", async function () {
    const check = await createCheck(undefined);

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, mode: "checkout", model: "sonnet" })), undefined);
  });

  it("compares a request without model as the default model", async function () {
    const check = await createCheck("sonnet");

    const mismatch = await check.mismatch(createRequest.run({ sessionId, mode: "checkout" }));

    assert.strictEqual(mismatch, "model opus doesn't match the session's model sonnet; a thread keeps its model");
  });

  it("accepts a diff question, which ignores the session", async function () {
    const check = await createCheck("sonnet");

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, mode: "diff", model: "local" })), undefined);
  });

  it("accepts a first question", async function () {
    const check = await createCheck("sonnet");

    assert.strictEqual(await check.mismatch(createRequest.run({ mode: "checkout", model: "opus" })), undefined);
  });

  it("accepts a session id without a record", async function () {
    const check = await createCheck("sonnet");
    const unknown = "33333333-3333-4333-8333-333333333333";

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId: unknown, mode: "checkout", model: "opus" })), undefined);
  });
});
