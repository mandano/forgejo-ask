import Clock from "@forgejo-ask/shared/test/Clock";
import type AppRuntime from "../../src/context/AppRuntime";
import Logger from "../logging/Logger";
import AgentQueryCalls from "../providers/anthropic/agent/AgentQueryCalls";

/**
 * A runtime that reaches nothing outside the test: a fixed clock, a recording logger, and a `query`
 * and `fetch` that answer nothing. Its environment holds a test Claude API key, which every
 * `anthropic` model needs.
 */
export default class CreateAppRuntime {
  public run(overrides: Partial<AppRuntime> = {}): AppRuntime {
    const queryCalls = new AgentQueryCalls([]);
    const time = new Date("2026-12-21T10:00:00Z");
    return {
      env: { ANTHROPIC_API_KEY: "sk-test" },
      home: "/h",
      clock: new Clock(time),
      logger: new Logger(),
      query: queryCalls.query(),
      fetch: CreateAppRuntime.refuse,
      ...overrides,
    };
  }

  private static async refuse(): Promise<Response> {
    throw new Error("no network in unit tests");
  }
}
