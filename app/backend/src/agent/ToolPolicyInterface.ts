/** What the agent may do with its tools in one run, and what it gets to see of their results. */
export default interface ToolPolicyInterface {
  /** The reason to deny the call, or `undefined` to let it run. */
  before(toolName: string, input: unknown): Promise<string | undefined>;
  /** A replacement for the tool's output, or `undefined` to pass the output on unchanged. */
  after(toolName: string, input: unknown, output: unknown): Promise<unknown>;
}
