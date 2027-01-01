import assert from "node:assert";
import { describe, it } from "node:test";
import type { HookInput } from "@anthropic-ai/claude-agent-sdk";
import ToolCallLog from "../../../../src/agent/ToolCallLog";
import ToolPolicy from "../../../agent/ToolPolicy";
import CreateWorkspaceHook from "./CreateWorkspaceHook";

describe("WorkspaceHook", function () {
  const createHook = new CreateWorkspaceHook();
  const base = { session_id: "s", transcript_path: "/t", cwd: "/c", tool_use_id: "u" };
  const toolUse: HookInput = { ...base, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command: "ls" } };
  const read: HookInput = { ...base, hook_event_name: "PreToolUse", tool_name: "Read", tool_input: { file_path: "/w/a.ts" } };
  const toolResult: HookInput = { ...base, hook_event_name: "PostToolUse", tool_name: "Glob", tool_input: {}, tool_response: { filenames: [".env"] } };

  it("denies a call the policy rejects", async function () {
    const hook = createHook.run(new ToolPolicy("Bash is not available."));

    const output = await hook.handle(toolUse);

    assert.deepStrictEqual(output, {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: "Bash is not available.",
      },
    });
  });

  it("returns nothing for an allowed call", async function () {
    const hook = createHook.run(new ToolPolicy());

    assert.deepStrictEqual(await hook.handle(toolUse), {});
  });

  it("replaces a result the policy filters", async function () {
    const hook = createHook.run(new ToolPolicy(undefined, { filenames: [] }));

    const output = await hook.handle(toolResult);

    assert.deepStrictEqual(output, { hookSpecificOutput: { hookEventName: "PostToolUse", updatedToolOutput: { filenames: [] } } });
  });

  it("hands the tool's result to the policy", async function () {
    const policy = new ToolPolicy();

    await createHook.run(policy).handle(toolResult);

    assert.deepStrictEqual(policy.outputs, [{ filenames: [".env"] }]);
  });

  it("passes a result the policy keeps unchanged", async function () {
    const hook = createHook.run(new ToolPolicy());

    assert.deepStrictEqual(await hook.handle(toolResult), {});
  });

  it("ignores other events", async function () {
    const hook = createHook.run(new ToolPolicy("no"));

    const output = await hook.handle({ ...base, hook_event_name: "Stop", stop_hook_active: false });

    assert.deepStrictEqual(output, {});
  });

  it("logs an allowed call", async function () {
    const calls = new ToolCallLog();

    await createHook.run(new ToolPolicy(), calls).handle(read);

    assert.deepStrictEqual(calls.drain(), [{ name: "Read", target: "a.ts" }]);
  });

  it("logs a denied call as denied", async function () {
    const calls = new ToolCallLog();

    await createHook.run(new ToolPolicy("no"), calls).handle(read);

    assert.deepStrictEqual(calls.drain(), [{ name: "Read", target: "a.ts", denied: true }]);
  });

  it("logs a call whose policy fails as denied", async function () {
    const calls = new ToolCallLog();
    const policy = new ToolPolicy();
    policy.before = async function () {
      throw new Error("git failed");
    };

    await assert.rejects(createHook.run(policy, calls).handle(read), /git failed/);

    assert.deepStrictEqual(calls.drain(), [{ name: "Read", target: "a.ts", denied: true }]);
  });

  it("logs nothing for a tool's result", async function () {
    const calls = new ToolCallLog();

    await createHook.run(new ToolPolicy(), calls).handle(toolResult);

    assert.deepStrictEqual(calls.drain(), []);
  });
});
