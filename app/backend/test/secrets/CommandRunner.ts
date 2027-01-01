import type CommandResultDto from "../../src/secrets/CommandResultDto";
import type CommandRunnerInterface from "../../src/secrets/CommandRunnerInterface";

/** Answers every command with one result, or throws the given error; records the calls. */
export default class CommandRunner implements CommandRunnerInterface {
  public readonly calls: { command: string; args: string[] }[] = [];

  public constructor(private readonly _result: CommandResultDto | Error) {}

  public async run(command: string, args: string[]): Promise<CommandResultDto> {
    this.calls.push({ command, args });
    if (this._result instanceof Error) {
      throw this._result;
    }

    return this._result;
  }
}
