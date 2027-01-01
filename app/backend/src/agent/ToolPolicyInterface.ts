/** What the agent may do with its tools in one run. */
export default interface ToolPolicyInterface {
  /** The reason to deny the call, or `undefined` to let it run. */
  before(toolName: string, input: unknown): Promise<string | undefined>;
}
