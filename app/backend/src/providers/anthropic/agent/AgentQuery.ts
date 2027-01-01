import type { Options, SDKMessage } from "@anthropic-ai/claude-agent-sdk";

/** The part of the Agent SDK's `query()` the answerer uses; `query` itself fits it. */
type AgentQuery = (params: { prompt: string; options: Options }) => AsyncIterable<SDKMessage>;

export default AgentQuery;
