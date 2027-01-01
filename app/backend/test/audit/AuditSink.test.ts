import assert from "node:assert";
import { describe, it } from "node:test";
import AuditLineFormatter from "../../src/audit/AuditLineFormatter";
import AuditLog from "../../src/audit/AuditLog";
import AuditSink from "../../src/audit/AuditSink";
import EventSink from "../ask/EventSink";
import Logger from "../logging/Logger";

describe("AuditSink", function () {
  const live = new AbortController().signal;

  function setup(): { sink: AuditSink; logger: Logger } {
    const logger = new Logger();
    const log = new AuditLog(logger, new AuditLineFormatter());
    return { sink: new AuditSink(new EventSink(), log, 7), logger };
  }

  it("records a tool call under its question's number", function () {
    const { sink, logger } = setup();

    sink.send({ type: "tool", call: { name: "Glob", target: "*.ts" } });

    assert.deepStrictEqual(logger.infos, ['question 7: allowed Glob "*.ts"']);
  });

  it("counts an answer as done even if the browser closed the connection right after", function () {
    const { sink } = setup();
    sink.send({ type: "done" });

    const outcome = sink.outcome(AbortSignal.abort());

    assert.strictEqual(outcome, "done");
  });

  it("counts a question without a last event as failed", function () {
    const { sink } = setup();

    const outcome = sink.outcome(live);

    assert.strictEqual(outcome, "failed");
  });
});
