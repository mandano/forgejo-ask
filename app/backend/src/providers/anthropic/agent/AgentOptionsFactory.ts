import type { Options } from "@anthropic-ai/claude-agent-sdk";
import type AgentRunDto from "../../../agent/AgentRunDto";
import type ToolCallDescriber from "../../../agent/ToolCallDescriber";
import type ToolCallLog from "../../../agent/ToolCallLog";
import type ToolPolicyFactoryInterface from "../../../agent/ToolPolicyFactoryInterface";
import WorkspaceToolGuard from "../../../agent/WorkspaceToolGuard";
import type ModelEffort from "../../../models/ModelEffort";
import type AgentEnvironment from "./AgentEnvironment";
import WorkspaceHook from "./WorkspaceHook";

/**
 * Agent SDK options for one run. The folder the agent reads is untrusted: no settings, hooks,
 * CLAUDE.md, MCP servers, skills or slash commands are loaded from it or from the user's config.
 * Only Read, Grep and Glob exist, and hooks apply the mode's tool policy before each call and to
 * each result. Each call is added to the run's log. A failing hook blocks the call instead of letting it through.
 */
export default class AgentOptionsFactory {
  private static readonly MAX_TURNS = 40;

  public constructor(
    private readonly _policies: ToolPolicyFactoryInterface,
    private readonly _describer: ToolCallDescriber,
    private readonly _environment: AgentEnvironment,
    private readonly _systemPrompt: string,
    private readonly _model: string,
    private readonly _effort: ModelEffort,
  ) {}

  public create(run: AgentRunDto, abortController: AbortController, calls: ToolCallLog): Options {
    const policy = this._policies.create(run.cwd);
    const hook = new WorkspaceHook(policy, this._describer, calls, run.cwd);
    const session = run.resume ? { resume: run.sessionId } : { sessionId: run.sessionId };
    const env = this._environment.build(run.sessionId);

    return {
      ...session,
      cwd: run.cwd,
      abortController,
      env,
      model: this._model,
      effort: this._effort,
      thinking: { type: "adaptive" },
      systemPrompt: this._systemPrompt,
      tools: WorkspaceToolGuard.TOOLS,
      allowedTools: WorkspaceToolGuard.TOOLS,
      permissionMode: "dontAsk",
      permissionPrompts: "none",
      settingSources: [],
      strictMcpConfig: true,
      skills: [],
      verbatimPrompts: true,
      includePartialMessages: true,
      persistSession: true,
      maxTurns: AgentOptionsFactory.MAX_TURNS,
      hooks: {
        PreToolUse: [{ hooks: [(input) => hook.handle(input)], onFailure: "block" }],
        PostToolUse: [{ hooks: [(input) => hook.handle(input)], onFailure: "block" }],
      },
    };
  }
}
