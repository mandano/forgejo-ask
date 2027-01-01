import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AgentSessionDto from "./AgentSessionDto";

/** Builds the prompt the agent gets for one question in its session. */
export default interface AgentPromptInterface {
  build(request: AskRequestDto, session: AgentSessionDto): string | Promise<string>;
}
