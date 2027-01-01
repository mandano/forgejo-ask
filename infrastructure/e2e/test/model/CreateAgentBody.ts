/** A streamed Messages request body that offers the agent's tools, with the given messages. */
export default class CreateAgentBody {
  public run(messages: object[], toolNames: string[] = ["Glob", "Grep", "Read"]): object {
    const tools = toolNames.map(function (name) {
      return { name, input_schema: { type: "object" } };
    });
    return { model: "claude-test", stream: true, tools, messages };
  }
}
