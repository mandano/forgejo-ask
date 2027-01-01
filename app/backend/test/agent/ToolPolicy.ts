import type ToolPolicyInterface from "../../src/agent/ToolPolicyInterface";

/** Denies with `reason`, or allows every call when there is none. */
export default class ToolPolicy implements ToolPolicyInterface {
  public constructor(private readonly _reason?: string) {}

  public async before(): Promise<string | undefined> {
    return this._reason;
  }
}
