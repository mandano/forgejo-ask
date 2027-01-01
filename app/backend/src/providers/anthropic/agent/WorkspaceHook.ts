import type { HookInput, HookJSONOutput, PostToolUseHookInput, PreToolUseHookInput } from "@anthropic-ai/claude-agent-sdk";
import type ToolCallDescriber from "../../../agent/ToolCallDescriber";
import type ToolCallLog from "../../../agent/ToolCallLog";
import type ToolPolicyInterface from "../../../agent/ToolPolicyInterface";

/**
 * The `PreToolUse` and `PostToolUse` hooks of one run: the policy can deny a tool call before it
 * runs, and replace its output before the model sees it. Every call goes into the log with the
 * policy's decision, so what the user is shown is what was enforced.
 */
export default class WorkspaceHook {
  public constructor(
    private readonly _policy: ToolPolicyInterface,
    private readonly _describer: ToolCallDescriber,
    private readonly _calls: ToolCallLog,
    private readonly _root: string,
  ) {}

  public async handle(input: HookInput): Promise<HookJSONOutput> {
    if (input.hook_event_name === "PreToolUse") {
      return this.before(input);
    }

    if (input.hook_event_name === "PostToolUse") {
      return this.after(input);
    }

    return {};
  }

  private async before(input: PreToolUseHookInput): Promise<HookJSONOutput> {
    const reason = await this.decide(input);
    if (reason === undefined) {
      await this.log(input, false);
      return {};
    }

    await this.log(input, true);
    return {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reason,
      },
    };
  }

  /** A policy that fails blocks the call (`onFailure`), so the call is logged as denied. */
  private async decide(input: PreToolUseHookInput): Promise<string | undefined> {
    try {
      return await this._policy.before(input.tool_name, input.tool_input);
    } catch (error) {
      await this.log(input, true);
      throw error;
    }
  }

  private async log(input: PreToolUseHookInput, denied: boolean): Promise<void> {
    const call = await this._describer.describe(input.tool_name, input.tool_input, this._root);
    if (call === undefined) {
      return;
    }

    const logged = denied ? { ...call, denied } : call;
    this._calls.add(logged);
  }

  private async after(input: PostToolUseHookInput): Promise<HookJSONOutput> {
    const output = await this._policy.after(input.tool_name, input.tool_input, input.tool_response);
    if (output === undefined) {
      return {};
    }

    return {
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        updatedToolOutput: output,
      },
    };
  }
}
