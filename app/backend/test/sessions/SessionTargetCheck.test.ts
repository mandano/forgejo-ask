import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import SessionTargetCheck from "../../src/sessions/SessionTargetCheck";
import SessionTargets from "../../src/sessions/SessionTargets";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionRecord from "./CreateSessionRecord";
import CreateSessionRegistry from "./CreateSessionRegistry";

describe("SessionTargetCheck", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const sessionId = CreateSessionRecord.SESSION_ID;
  const mismatch = "the question's repository or target doesn't match its session's; a thread keeps its target";

  afterEach(async function () {
    await temp.remove();
  });

  /** A check whose registry holds one checkout session about PR 1 of `spike/demo`; the backend default is `checkout`. */
  async function createCheck(): Promise<SessionTargetCheck> {
    const registry = new CreateSessionRegistry().run(await temp.run());
    await registry.save(new CreateSessionRecord().run());
    return new SessionTargetCheck(registry, "checkout", new SessionTargets());
  }

  it("accepts a follow-up about its session's PR", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId })), undefined);
  });

  it("accepts a follow-up whose PR title changed", async function () {
    const check = await createCheck();
    const target = { ...createRequest.prTarget(1), title: "Renamed" };

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, target })), undefined);
  });

  it("refuses a follow-up about another PR", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, target: createRequest.prTarget(2) })), mismatch);
  });

  it("refuses a follow-up about a commit", async function () {
    const check = await createCheck();
    const target = createRequest.commitTarget("a".repeat(40));

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, target })), mismatch);
  });

  it("refuses a follow-up about another repository", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, repo: "spike/other" })), mismatch);
  });

  it("accepts a diff question, which ignores the session", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId, mode: "diff", target: createRequest.prTarget(2) })), undefined);
  });

  it("accepts a first question", async function () {
    const check = await createCheck();

    assert.strictEqual(await check.mismatch(createRequest.run({ target: createRequest.prTarget(2) })), undefined);
  });

  it("accepts a session id the backend has no record of", async function () {
    const check = await createCheck();
    const unknown = "33333333-3333-4333-8333-333333333333";

    assert.strictEqual(await check.mismatch(createRequest.run({ sessionId: unknown, target: createRequest.prTarget(2) })), undefined);
  });
});
