import type GitCommandInterface from "../src/GitCommandInterface";

/**
 * Answers each git command with the output given for its arguments joined by spaces, and throws
 * for any other command, as git would for an unknown revision.
 */
export default class GitCommand implements GitCommandInterface {
  public constructor(private readonly _outputs: Record<string, string>) {}

  public run(args: string[]): string {
    const key = args.join(" ");
    const output = this._outputs[key];
    if (output === undefined) {
      throw new Error(`unexpected git command: ${key}`);
    }

    return output;
  }
}
