import type AgentEventDto from "./AgentEventDto";
import type AgentRunDto from "./AgentRunDto";

export default interface AgentAnswererInterface {
  /**
   * Yields the answer text as the agent writes it, and its tool calls as it makes them. Rejects with `AnswerRefusedError` or
   * `AnswerFailedError`, and stops early when `signal` aborts.
   */
  stream(run: AgentRunDto, signal: AbortSignal): AsyncIterable<AgentEventDto>;
}
