import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type CommandResultDto from "./CommandResultDto";
import type CommandRunnerInterface from "./CommandRunnerInterface";

const execFileAsync = promisify(execFile);

/** Runs a program with `execFile`, so no shell parses the arguments. */
export default class CommandRunner implements CommandRunnerInterface {
  public async run(command: string, args: string[]): Promise<CommandResultDto> {
    try {
      const { stdout } = await execFileAsync(command, args);
      return { started: true, exitCode: 0, stdout };
    } catch (error) {
      return this.failure(error);
    }
  }

  /** Maps a missing program and a non-zero exit to results; anything else (a signal) is rethrown. */
  private failure(error: unknown): CommandResultDto {
    if (!(error instanceof Error) || !("code" in error)) {
      throw error;
    }

    if (error.code === "ENOENT") {
      return { started: false };
    }

    if (typeof error.code !== "number") {
      throw error;
    }

    const stdout = "stdout" in error && typeof error.stdout === "string" ? error.stdout : "";
    return { started: true, exitCode: error.code, stdout };
  }
}
