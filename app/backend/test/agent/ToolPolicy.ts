import type ToolPolicyInterface from "../../src/agent/ToolPolicyInterface";

/** Denies with `reason` and replaces every output with `replacement`; records the outputs it saw. */
export default class ToolPolicy implements ToolPolicyInterface {
  public readonly outputs: unknown[] = [];

  public constructor(
    private readonly _reason?: string,
    private readonly _replacement?: unknown,
  ) {}

  public async before(): Promise<string | undefined> {
    return this._reason;
  }

  public async after(_toolName: string, _input: unknown, output: unknown): Promise<unknown> {
    this.outputs.push(output);
    return this._replacement;
  }
}
