import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import AgentAskStreamer from "../../src/agent/AgentAskStreamer";
import AgentPromptBuilder from "../../src/agent/AgentPromptBuilder";
import MovedCommitNote from "../../src/agent/MovedCommitNote";
import AnswerFailedError from "../../src/ask/AnswerFailedError";
import ErrorEventFactory from "../../src/ask/ErrorEventFactory";
import CreateContextFormatter from "../ask/CreateContextFormatter";
import CreateAskRequest from "../ask/CreateAskRequest";
import EventSink from "../ask/EventSink";
import CreateTempDir from "../files/CreateTempDir";
import Logger from "../logging/Logger";
import CreateSessionWorld from "../sessions/CreateSessionWorld";
import SessionCleaner from "../sessions/SessionCleaner";
import AgentAnswerer from "./AgentAnswerer";

describe("AgentAskStreamer", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const [firstId] = CreateSessionWorld.IDS;
  const failure = "Could not set up the session.";
  const missingSha = "f".repeat(40);

  afterEach(async function () {
    await temp.remove();
  });

  type Run = { sink: EventSink; cleaner: SessionCleaner; logger: Logger };

  async function run(answerer: AgentAnswerer, overrides: Partial<AskRequestDto> = {}, signal = new AbortController().signal): Promise<Run> {
    const world = await new CreateSessionWorld().run(await temp.run(), await temp.run());
    const cleaner = new SessionCleaner();
    const logger = new Logger();
    const prompts = new AgentPromptBuilder(new CreateContextFormatter().run(), new MovedCommitNote());
    const streamer = new AgentAskStreamer(world.planner, prompts, answerer, cleaner, new ErrorEventFactory(logger), logger, failure);
    const sink = new EventSink();
    await streamer.stream(createRequest.run(overrides), sink, signal);
    return { sink, cleaner, logger };
  }

  it("sends the session, the deltas and then done", async function () {
    const { sink } = await run(new AgentAnswerer(["Hel", "lo"]), { model: "opus" });

    assert.deepStrictEqual(sink.events, [
      { type: "session", sessionId: firstId, mode: "checkout", model: "opus" },
      { type: "delta", text: "Hel" },
      { type: "delta", text: "lo" },
      { type: "done" },
    ]);
  });

  it("runs the agent in the checkout", async function () {
    const answerer = new AgentAnswerer([]);

    await run(answerer);

    const agentRun = answerer.runs[0];
    if (agentRun === undefined) {
      assert.fail("the agent should run");
    }
    assert.match(agentRun.cwd, /\/worktrees\/[0-9a-f]{32}$/);
  });

  it("keeps a completed new session", async function () {
    const { cleaner } = await run(new AgentAnswerer(["a"]));

    assert.deepStrictEqual(cleaner.cleaned, []);
  });

  it("deletes a new session whose first answer failed", async function () {
    const { cleaner } = await run(new AgentAnswerer([], new AnswerFailedError("Rate limit.")));

    assert.deepStrictEqual(cleaner.cleaned, [firstId]);
  });

  it("deletes a new session whose first answer was aborted", async function () {
    const controller = new AbortController();
    controller.abort();

    const { cleaner, sink } = await run(new AgentAnswerer(["a"], new Error("aborted")), {}, controller.signal);

    assert.deepStrictEqual([cleaner.cleaned, sink.events.length], [[firstId], 1]);
  });

  it("keeps a known session when a follow-up fails", async function () {
    const knownId = "33333333-3333-4333-8333-333333333333";

    const { cleaner } = await run(new AgentAnswerer([], new AnswerFailedError("x")), { sessionId: knownId });

    assert.deepStrictEqual(cleaner.cleaned, []);
  });

  it("reports a failed checkout without a session", async function () {
    const { sink } = await run(new AgentAnswerer([]), { target: createRequest.prTarget(2) });

    assert.deepStrictEqual(sink.events, [
      { type: "error", message: failure },
    ]);
  });

  it("logs which git command failed", async function () {
    const { logger } = await run(new AgentAnswerer([]), { target: createRequest.prTarget(2) });

    assert.deepStrictEqual(logger.errors, ["session setup failed: git fetch failed"]);
  });

  it("shows the reason a session can't be set up when the reviewer can fix it", async function () {
    const { sink } = await run(new AgentAnswerer([]), { target: createRequest.commitTarget(missingSha) });

    assert.deepStrictEqual(sink.events, [
      {
        type: "error",
        message: `The backend could not fetch commit ${missingSha} from Forgejo. It may be gone after a force push; reload the page and ask again. If it persists, check the backend's Forgejo token.`,
      },
    ]);
  });

  it("doesn't log a reason the reviewer can fix", async function () {
    const { logger } = await run(new AgentAnswerer([]), { target: createRequest.commitTarget(missingSha) });

    assert.deepStrictEqual(logger.errors, []);
  });

  it("passes a tool call on in its place between the deltas", async function () {
    const { sink } = await run(new AgentAnswerer(["a", { name: "Read", target: "a.ts" }, "b"]));

    assert.deepStrictEqual(sink.events.slice(1, -1), [
      { type: "delta", text: "a" },
      { type: "tool", call: { name: "Read", target: "a.ts" } },
      { type: "delta", text: "b" },
    ]);
  });
});
