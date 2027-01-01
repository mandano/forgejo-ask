import type CommandOptions from "../../src/process/CommandOptions";
import type CommandRunnerInterface from "../../src/process/CommandRunnerInterface";

type CommandCall = {
  command: string;
  args: string[];
  options: CommandOptions;
};

/** Records every command instead of running it, and answers with a fixed stdout. */
export default class CommandRunner implements CommandRunnerInterface {
  public readonly calls: CommandCall[] = [];

  public constructor(private readonly _stdout: string = "") {}

  /** The call at the index; throws when there was none, so a test needs no optional chaining. */
  public callAt(index: number): CommandCall {
    const call = this.calls[index];
    if (call === undefined) {
      throw new Error(`No command was run at index ${index}`);
    }

    return call;
  }

  public run(command: string, args: string[], options: CommandOptions): string {
    this.calls.push({ command, args, options });
    return this._stdout;
  }
}
