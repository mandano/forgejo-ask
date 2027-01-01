import childProcess from "node:child_process";
import type CommandOptions from "./CommandOptions";
import type CommandRunnerInterface from "./CommandRunnerInterface";

/** Runs a command without a shell; its stderr goes to the run's log, and a failure throws. */
export default class CommandRunner implements CommandRunnerInterface {
  private static readonly MAX_BUFFER_BYTES = 64 * 1024 * 1024;

  public run(command: string, args: string[], options: CommandOptions): string {
    return childProcess.execFileSync(command, args, {
      cwd: options.cwd,
      env: options.env,
      encoding: "utf8",
      maxBuffer: CommandRunner.MAX_BUFFER_BYTES,
      stdio: ["ignore", "pipe", "inherit"],
    });
  }
}
