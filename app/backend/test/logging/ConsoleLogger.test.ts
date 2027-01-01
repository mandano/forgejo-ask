import assert from "node:assert";
import { describe, it } from "node:test";
import ConsoleLogger from "../../src/logging/ConsoleLogger";
import Clock from "@forgejo-ask/shared/test/Clock";

class Sink {
  public readonly logs: string[] = [];
  public readonly errors: string[] = [];

  public log(line: string): void {
    this.logs.push(line);
  }

  public error(line: string): void {
    this.errors.push(line);
  }
}

describe("ConsoleLogger", function () {
  const clock = new Clock(new Date("2026-12-13T10:00:00.000Z"));

  it("writes info lines to log", function () {
    const sink = new Sink();
    const logger = new ConsoleLogger(sink, clock);

    logger.info("listening", "AskServer");

    assert.deepStrictEqual(sink.logs, ["2026-12-13T10:00:00.000Z INFO [AskServer] listening"]);
  });

  it("writes error lines to error", function () {
    const sink = new Sink();
    const logger = new ConsoleLogger(sink, clock);

    logger.error("failed", "AskHandler");

    assert.deepStrictEqual(sink.errors, ["2026-12-13T10:00:00.000Z ERROR [AskHandler] failed"]);
  });
});
