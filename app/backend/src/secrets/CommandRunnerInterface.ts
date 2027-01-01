import type CommandResultDto from "./CommandResultDto";

/** Runs a program without a shell. A non-zero exit is a result, not an error. */
export default interface CommandRunnerInterface {
  run(command: string, args: string[]): Promise<CommandResultDto>;
}
