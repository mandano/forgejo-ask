import type AgentAnswererInterface from "../../../agent/AgentAnswererInterface";
import type AgentEventDto from "../../../agent/AgentEventDto";
import type AgentRunDto from "../../../agent/AgentRunDto";
import ToolCallLog from "../../../agent/ToolCallLog";
import type AgentMessageReader from "./AgentMessageReader";
import type AgentOptionsFactory from "./AgentOptionsFactory";
import type AgentQuery from "./AgentQuery";

/** Answers through the Claude Agent SDK, which runs Claude Code with read-only tools in the worktree. */
export default class ClaudeAgentAnswerer implements AgentAnswererInterface {
  public constructor(
    private readonly _query: AgentQuery,
    private readonly _options: AgentOptionsFactory,
    private readonly _reader: AgentMessageReader,
  ) {}

  public async *stream(run: AgentRunDto, signal: AbortSignal): AsyncIterable<AgentEventDto> {
    const controller = new AbortController();
    if (signal.aborted) {
      controller.abort();
    }
    signal.addEventListener("abort", () => controller.abort(), { once: true });

    const calls = new ToolCallLog();
    const options = this._options.create(run, controller, calls);
    const messages = this._query({ prompt: run.prompt, options });
    yield* this._reader.events(messages, calls);
  }
}
