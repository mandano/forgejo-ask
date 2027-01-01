import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import type AgentAnswererInterface from "../../src/agent/AgentAnswererInterface";
import type AgentEventDto from "../../src/agent/AgentEventDto";
import type AgentRunDto from "../../src/agent/AgentRunDto";

/** Yields fixed deltas (a string) and tool calls, then optionally throws. Records the runs it was given. */
export default class AgentAnswerer implements AgentAnswererInterface {
  public readonly runs: AgentRunDto[] = [];

  public constructor(
    private readonly _outputs: (string | ToolCallDto)[],
    private readonly _failure?: unknown,
  ) {}

  public async *stream(run: AgentRunDto, signal: AbortSignal): AsyncIterable<AgentEventDto> {
    this.runs.push(run);
    for (const output of this._outputs) {
      if (signal.aborted) {
        return;
      }
      yield typeof output === "string" ? { type: "delta", text: output } : { type: "tool", call: output };
    }

    if (this._failure !== undefined) {
      throw this._failure;
    }
  }
}
