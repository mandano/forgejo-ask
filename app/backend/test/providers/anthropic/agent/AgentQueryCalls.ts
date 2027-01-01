import type { Options, SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import type AgentQuery from "../../../../src/providers/anthropic/agent/AgentQuery";

/** An `AgentQuery` double: records each call and replays the given messages. */
export default class AgentQueryCalls {
  public readonly calls: { prompt: string; options: Options }[] = [];

  public constructor(private readonly _messages: SDKMessage[]) {}

  public query(): AgentQuery {
    const calls = this.calls;
    const messages = this._messages;
    return async function* (params) {
      calls.push(params);
      yield* messages;
    };
  }
}
