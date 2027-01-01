import type CommandOptions from "./CommandOptions";

/** Runs a command to its end and returns its stdout. */
export default interface CommandRunnerInterface {
  run(command: string, args: string[], options: CommandOptions): string;
}
