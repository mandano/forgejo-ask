import assert from "node:assert";
import { describe, it } from "node:test";
import type AgentRunDto from "../../../../src/agent/AgentRunDto";
import ToolCallLog from "../../../../src/agent/ToolCallLog";
import CreateAgentOptionsFactory from "./CreateAgentOptionsFactory";

describe("AgentOptionsFactory", function () {
  const factory = new CreateAgentOptionsFactory().run({ FORGEJO_ASK_SECRET: "s", PATH: "/bin" });
  const run: AgentRunDto = { cwd: "/w", prompt: "q", sessionId: "s1", resume: false };

  it("starts a new session with the given id", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    assert.deepStrictEqual([options.sessionId, options.resume], ["s1", undefined]);
  });

  it("resumes an existing session", function () {
    const options = factory.create({ ...run, resume: true }, new AbortController(), new ToolCallLog());

    assert.deepStrictEqual([options.resume, options.sessionId], ["s1", undefined]);
  });

  it("offers only the read-only tools", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    assert.deepStrictEqual(options.tools, ["Read", "Grep", "Glob"]);
  });

  it("loads no settings from the checkout or the user", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    assert.deepStrictEqual([options.settingSources, options.strictMcpConfig, options.skills], [[], true, []]);
  });

  it("denies anything that would need a permission prompt", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    assert.deepStrictEqual([options.permissionMode, options.permissionPrompts], ["dontAsk", "none"]);
  });

  it("runs in the worktree", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    assert.strictEqual(options.cwd, "/w");
  });

  it("keeps the backend's settings out of the agent's environment", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    if (options.env === undefined) {
      assert.fail("env should be set");
    }
    assert.deepStrictEqual([options.env.FORGEJO_ASK_SECRET, options.env.PATH], [undefined, "/bin"]);
  });

  it("gives the run its session's config folder", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    if (options.env === undefined) {
      assert.fail("env should be set");
    }
    assert.strictEqual(options.env.CLAUDE_CONFIG_DIR, "/data/claude/s1");
  });

  it("blocks the tool call when the guard hook fails", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    const matcher = options.hooks?.PreToolUse?.[0];
    if (matcher === undefined) {
      assert.fail("a PreToolUse hook should be registered");
    }
    assert.strictEqual(matcher.onFailure, "block");
  });

  it("blocks the tool result when the filter hook fails", function () {
    const options = factory.create(run, new AbortController(), new ToolCallLog());

    const matcher = options.hooks?.PostToolUse?.[0];
    if (matcher === undefined) {
      assert.fail("a PostToolUse hook should be registered");
    }
    assert.strictEqual(matcher.onFailure, "block");
  });

  it("logs the run's tool calls", async function () {
    const calls = new ToolCallLog();
    const options = factory.create(run, new AbortController(), calls);
    const hook = options.hooks?.PreToolUse?.[0]?.hooks[0];
    if (hook === undefined) {
      assert.fail("a PreToolUse hook should be registered");
    }

    const input = { session_id: "s", transcript_path: "/t", cwd: "/w", tool_use_id: "u", tool_name: "Read", tool_input: { file_path: "/etc/passwd" } };
    await hook({ ...input, hook_event_name: "PreToolUse" }, "u", { signal: new AbortController().signal });

    assert.deepStrictEqual(calls.drain(), [{ name: "Read", target: "/etc/passwd", denied: true }]);
  });
});
