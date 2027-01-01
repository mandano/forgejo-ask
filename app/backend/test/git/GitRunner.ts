import type GitRunnerInterface from "../../src/git/GitRunnerInterface";

export type GitCall = { args: string[]; env: Record<string, string> };

/** Answers every command with `output` and records the calls. */
export default class GitRunner implements GitRunnerInterface {
  public readonly calls: GitCall[] = [];

  public constructor(private readonly _output = "") {}

  public async run(args: string[], env: Record<string, string> = {}): Promise<string> {
    this.calls.push({ args, env });
    return this._output;
  }
}
