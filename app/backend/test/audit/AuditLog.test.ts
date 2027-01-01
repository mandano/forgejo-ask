import assert from "node:assert";
import { describe, it } from "node:test";
import AuditLineFormatter from "../../src/audit/AuditLineFormatter";
import AuditLog from "../../src/audit/AuditLog";
import CreateAskRequest from "../ask/CreateAskRequest";
import Logger from "../logging/Logger";

describe("AuditLog", function () {
  const request = new CreateAskRequest().run();

  function setup(): { log: AuditLog; logger: Logger } {
    const logger = new Logger();
    const lines = new AuditLineFormatter();
    return { log: new AuditLog(logger, lines), logger };
  }

  it("writes a question's target and sizes", function () {
    const { log, logger } = setup();

    log.begin(request, "diff");

    const starts = logger.infos.map((line) => line.split(" ").slice(0, 3).join(" "));
    assert.deepStrictEqual(starts, ["question 1: mode", "question 1: characters"]);
  });

  it("numbers the questions", function () {
    const { log } = setup();
    log.begin(request, "diff");

    const id = log.begin(request, "diff");

    assert.strictEqual(id, 2);
  });

  it("writes a tool call under its question's number", function () {
    const { log, logger } = setup();

    log.toolCall(3, { name: "Read", target: "a.ts" });

    assert.deepStrictEqual(logger.infos, ['question 3: allowed Read "a.ts"']);
  });

  it("writes how a question ended", function () {
    const { log, logger } = setup();

    log.end(3, "aborted");

    assert.deepStrictEqual(logger.infos, ["question 3: aborted"]);
  });
});
