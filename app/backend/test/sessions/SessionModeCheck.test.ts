import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import SessionModeCheck from "../../src/sessions/SessionModeCheck";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionRecord from "./CreateSessionRecord";
import CreateSessionRegistry from "./CreateSessionRegistry";

describe("SessionModeCheck", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const sessionId = CreateSessionRecord.SESSION_ID;

  afterEach(async function () {
    await temp.remove();
  });

  /** A check whose registry holds one checkout session; the backend default is `checkout`. */
  async function createCheck(): Promise<SessionModeCheck> {
    const registry = new CreateSessionRegistry().run(await temp.run());
    await registry.save(new CreateSessionRecord().run());
    return new SessionModeCheck(registry, "checkout");
  }

  it("accepts a follow-up in its session's mode", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, mode: "checkout" })), undefined);
  });

  it("refuses a follow-up to a session of the removed working-copy mode", async function () {
    const registry = new CreateSessionRegistry().run(await temp.run());
    await registry.save({ sessionId, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 } });
    const check = new SessionModeCheck(registry, "checkout");

    const mismatch = await check.mismatch(createRequest.run({ sessionId, mode: "checkout" }));

    assert.strictEqual(mismatch, SessionModeCheck.RETIRED);
  });

  it("compares a request without mode as the backend default", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId })), undefined);
  });

  it("accepts a diff question, which ignores the session", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, mode: "diff" })), undefined);
  });

  it("accepts a first question", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ mode: "checkout" })), undefined);
  });

  it("accepts a session id without a record", async function () {
    const check = await createCheck();
    const unknown = "33333333-3333-4333-8333-333333333333";

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId: unknown, mode: "checkout" })), undefined);
  });
});
