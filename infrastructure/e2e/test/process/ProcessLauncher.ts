import type CommandOptions from "../../src/process/CommandOptions";
import type ProcessLauncherInterface from "../../src/process/ProcessLauncherInterface";

type StartCall = {
  command: string;
  args: string[];
  options: CommandOptions;
};

/** Records every start instead of spawning a process. */
export default class ProcessLauncher implements ProcessLauncherInterface {
  public readonly starts: StartCall[] = [];
  public stopped = false;

  public start(command: string, args: string[], options: CommandOptions): void {
    this.starts.push({ command, args, options });
  }

  /** The start at the index; throws when there was none, so a test needs no optional chaining. */
  public startAt(index: number): StartCall {
    const start = this.starts[index];
    if (start === undefined) {
      throw new Error(`No process was started at index ${index}`);
    }

    return start;
  }

  public async stopAll(): Promise<void> {
    this.stopped = true;
  }
}
