import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";

/** What an agent run reports while it answers: the answer's text and the agent's tool calls. */
type AgentEventDto = Extract<StreamEventDto, { type: "delta" | "tool" }>;

export default AgentEventDto;
