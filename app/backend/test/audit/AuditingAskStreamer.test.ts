import assert from "node:assert";
import { describe, it } from "node:test";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import AuditingAskStreamer from "../../src/audit/AuditingAskStreamer";
import AuditLineFormatter from "../../src/audit/AuditLineFormatter";
import AuditLog from "../../src/audit/AuditLog";
import CreateAskRequest from "../ask/CreateAskRequest";
import EventSink from "../ask/EventSink";
import Logger from "../logging/Logger";
import EventStreamer from "./EventStreamer";

describe("AuditingAskStreamer", function () {
  const SHA = "0123456789abcdef0123456789abcdef01234567";
  const MARKER = "MARKER";
  const createRequest = new CreateAskRequest();
  const live = new AbortController().signal;

  /** A request whose every text holds the marker; only the names the log may show don't. */
  function marked(overrides: Partial<AskRequestDto> = {}): AskRequestDto {
    return createRequest.run({
      question: `${MARKER} question`,
      target: { kind: "pr", pr: 1, title: `${MARKER} title`, description: `${MARKER} description` },
      hunk: `${MARKER} hunk`,
      diff: `${MARKER} diff`,
      history: [{ role: "user", text: `${MARKER} earlier` }, { role: "assistant", text: `${MARKER} answer` }],
      ...overrides,
    });
  }

  async function run(request: AskRequestDto, streamer: EventStreamer, signal = live): Promise<{ logger: Logger; sink: EventSink }> {
    const logger = new Logger();
    const sink = new EventSink();
    const log = new AuditLog(logger, new AuditLineFormatter());
    await new AuditingAskStreamer(streamer, log, "checkout").stream(request, sink, signal);
    return { logger, sink };
  }

  it("passes every event on", async function () {
    const events: StreamEventDto[] = [
      { type: "session", sessionId: "s1" },
      { type: "tool", call: { name: "Read", target: "a.ts" } },
      { type: "delta", text: "Hi" },
      { type: "done" },
    ];

    const { sink } = await run(createRequest.run(), new EventStreamer(events));

    assert.deepStrictEqual(sink.events, events);
  });

  it("logs the default mode for a request without one", async function () {
    const { logger } = await run(createRequest.run(), new EventStreamer([{ type: "done" }]));

    assert.match(logger.infos[0] ?? "", /^question 1: mode checkout,/);
  });

  it("logs the tool calls and the end, in order", async function () {
    const streamer = new EventStreamer([
      { type: "tool", call: { name: "Read", target: "a.ts" } },
      { type: "tool", call: { name: "Read", target: "/etc/passwd", denied: true } },
      { type: "done" },
    ]);

    const { logger } = await run(createRequest.run(), streamer);

    assert.deepStrictEqual(logger.infos.slice(2), ['question 1: allowed Read "a.ts"', 'question 1: denied Read "/etc/passwd"', "question 1: done"]);
  });

  it("logs a question that ended with an error as failed", async function () {
    const { logger } = await run(createRequest.run(), new EventStreamer([{ type: "error", message: "rate limited" }]));

    assert.strictEqual(logger.infos.at(-1), "question 1: failed");
  });

  it("logs a question the browser stopped as aborted", async function () {
    const { logger } = await run(createRequest.run(), new EventStreamer([]), AbortSignal.abort());

    assert.strictEqual(logger.infos.at(-1), "question 1: aborted");
  });

  it("logs a question whose streamer throws as failed", async function () {
    const logger = new Logger();
    const log = new AuditLog(logger, new AuditLineFormatter());
    const streamer = new AuditingAskStreamer(new EventStreamer([], new Error("broken")), log, "checkout");

    await assert.rejects(streamer.stream(createRequest.run(), new EventSink(), live), /broken/);

    assert.strictEqual(logger.infos.at(-1), "question 1: failed");
  });

  describe("never logs a text", function () {
    const answer = new EventStreamer([{ type: "delta", text: `${MARKER} answer` }, { type: "done" }]);

    it("of a PR question or its answer", async function () {
      const { logger } = await run(marked(), answer);

      assert.doesNotMatch(logger.infos.join("\n"), /MARKER/);
    });

    it("of a commit question", async function () {
      const target = { kind: "commit" as const, sha: SHA, title: `${MARKER} title`, message: `${MARKER} message` };

      const { logger } = await run(marked({ target }), answer);

      assert.doesNotMatch(logger.infos.join("\n"), /MARKER/);
    });

    it("of a viewed file", async function () {
      const text = { text: `${MARKER} file`, firstLine: 1, trimmed: false };
      const target = { ...createRequest.fileTarget(SHA), text };

      const { logger } = await run(marked({ target }), answer);

      assert.doesNotMatch(logger.infos.join("\n"), /MARKER/);
    });

    it("of an error message", async function () {
      const { logger } = await run(marked(), new EventStreamer([{ type: "error", message: `${MARKER} error` }]));

      assert.doesNotMatch(logger.infos.join("\n"), /MARKER/);
    });
  });
});
