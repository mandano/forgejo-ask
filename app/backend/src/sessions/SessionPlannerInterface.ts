import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AgentSessionDto from "../agent/AgentSessionDto";

/** Finds or sets up the agent session for a question, in one agent mode. */
export default interface SessionPlannerInterface {
  /** Rejects with `SessionUnavailableError` when the reviewer can fix the cause, otherwise with any error. */
  prepare(request: AskRequestDto): Promise<AgentSessionDto>;
}
