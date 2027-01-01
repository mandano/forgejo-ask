import assert from "node:assert";
import { describe, it } from "node:test";
import DataPaths from "../../../../src/files/DataPaths";
import type AgentEndpoint from "../../../../src/providers/anthropic/agent/AgentEndpoint";
import AgentEnvironment from "../../../../src/providers/anthropic/agent/AgentEnvironment";

describe("AgentEnvironment", function () {
  const paths = new DataPaths("/data");
  const sessionId = "11111111-1111-4111-8111-111111111111";
  const defaultEndpoint: AgentEndpoint = { apiKey: "sk-entry", baseUrl: undefined };

  function build(
    env: Record<string, string | undefined>,
    catalogKeyEnvs: string[] = [],
    endpoint: AgentEndpoint = defaultEndpoint,
  ): Record<string, string | undefined> {
    return new AgentEnvironment(env, paths, catalogKeyEnvs, endpoint).build(sessionId);
  }

  it("drops the backend's own settings", function () {
    const env = build({ FORGEJO_ASK_SECRET: "s", FORGEJO_ASK_FORGEJO_TOKEN: "t" });

    assert.deepStrictEqual([env.FORGEJO_ASK_SECRET, env.FORGEJO_ASK_FORGEJO_TOKEN], [undefined, undefined]);
  });

  it("drops every key variable of the catalog", function () {
    const env = build({ OPENAI_API_KEY: "o", GATEWAY_KEY: "g" }, ["OPENAI_API_KEY", "GATEWAY_KEY"]);

    assert.deepStrictEqual([env.OPENAI_API_KEY, env.GATEWAY_KEY], [undefined, undefined]);
  });

  it("puts the entry's key in ANTHROPIC_API_KEY", function () {
    const env = build({ ANTHROPIC_API_KEY: "other", GATEWAY_KEY: "g" }, ["ANTHROPIC_API_KEY", "GATEWAY_KEY"], { apiKey: "g", baseUrl: undefined });

    assert.strictEqual(env.ANTHROPIC_API_KEY, "g");
  });

  it("drops the variables that lead Claude Code to a Claude login", function () {
    const env = build({
      CLAUDE_CODE_OAUTH_TOKEN: "oauth",
      CLAUDE_SECURESTORAGE_CONFIG_DIR: "/home/u/.claude",
      ANTHROPIC_PROFILE: "work",
      ANTHROPIC_CONFIG_DIR: "/home/u/.config/anthropic",
    });

    const values = [env.CLAUDE_CODE_OAUTH_TOKEN, env.CLAUDE_SECURESTORAGE_CONFIG_DIR, env.ANTHROPIC_PROFILE, env.ANTHROPIC_CONFIG_DIR];
    assert.deepStrictEqual(values, [undefined, undefined, undefined, undefined]);
  });

  it("names no folder of the user's own Claude Code config", function () {
    const env = build({ CLAUDE_CONFIG_DIR: "/home/u/custom" });

    assert.strictEqual("CLAUDE_SECURESTORAGE_CONFIG_DIR" in env, false);
  });

  it("puts the entry's base URL in ANTHROPIC_BASE_URL", function () {
    const env = build({ ANTHROPIC_BASE_URL: "http://other" }, [], { apiKey: "k", baseUrl: "http://gateway" });

    assert.strictEqual(env.ANTHROPIC_BASE_URL, "http://gateway");
  });

  it("keeps the backend's ANTHROPIC_BASE_URL for an entry without one", function () {
    const env = build({ ANTHROPIC_BASE_URL: "http://proxy" });

    assert.strictEqual(env.ANTHROPIC_BASE_URL, "http://proxy");
  });

  it("drops ANTHROPIC_AUTH_TOKEN for an entry with its own base URL", function () {
    const env = build({ ANTHROPIC_AUTH_TOKEN: "t" }, [], { apiKey: "k", baseUrl: "http://gateway" });

    assert.strictEqual(env.ANTHROPIC_AUTH_TOKEN, undefined);
  });

  it("keeps everything else", function () {
    const env = build({ PATH: "/bin", ANTHROPIC_AUTH_TOKEN: "t" });

    assert.deepStrictEqual([env.PATH, env.ANTHROPIC_AUTH_TOKEN], ["/bin", "t"]);
  });

  it("turns off Claude Code's traffic besides the answer", function () {
    const env = build({});

    assert.strictEqual(env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC, "1");
  });

  it("keeps that traffic off when the backend's own variable is empty", function () {
    const env = build({ CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "" });

    assert.strictEqual(env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC, "1");
  });

  it("gives the session its own config folder", function () {
    const env = build({ CLAUDE_CONFIG_DIR: "/home/u/custom" });

    assert.strictEqual(env.CLAUDE_CONFIG_DIR, `/data/claude/${sessionId}`);
  });
});
