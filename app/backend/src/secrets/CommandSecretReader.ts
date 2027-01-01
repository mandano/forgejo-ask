import type LoggerInterface from "../logging/LoggerInterface";
import type CommandResultDto from "./CommandResultDto";
import type CommandRunnerInterface from "./CommandRunnerInterface";

/**
 * Reads one secret from a keyring tool's output. A failing command means the secret isn't there
 * (no entry, no folder, a locked wallet), so the next store is tried. A tool that isn't installed
 * is reported once and not run again. A tool that crashes (a signal, no permission to run it) is
 * logged with the variable's name and the reason, never its output, and the next store is tried.
 */
export default class CommandSecretReader {
  private readonly _missing = new Set<string>();

  public constructor(
    private readonly _runner: CommandRunnerInterface,
    private readonly _logger: LoggerInterface,
  ) {}

  public async read(name: string, command: string, args: string[]): Promise<string | undefined> {
    if (this._missing.has(command)) {
      return undefined;
    }

    const result = await this.tryRun(name, command, args);
    if (result === undefined) {
      return undefined;
    }

    if (!result.started) {
      this._missing.add(command);
      this._logger.info(`${command} is not installed, so the backend skips it`, CommandSecretReader.name);
      return undefined;
    }

    if (result.exitCode !== 0) {
      return undefined;
    }

    const value = result.stdout.replace(/\r?\n$/, "");
    return value === "" ? undefined : value;
  }

  private async tryRun(name: string, command: string, args: string[]): Promise<CommandResultDto | undefined> {
    try {
      return await this._runner.run(command, args);
    } catch (error) {
      const reason = this.reason(error);
      this._logger.error(`${command} failed for ${name} (${reason}), so the backend tries the next store`, CommandSecretReader.name);
      return undefined;
    }
  }

  /** The signal or error code only: the message and the output could contain the secret. */
  private reason(error: unknown): string {
    if (!(error instanceof Error)) {
      return typeof error;
    }

    if ("signal" in error && typeof error.signal === "string") {
      return `signal ${error.signal}`;
    }

    if ("code" in error && typeof error.code === "string") {
      return error.code;
    }

    return error.name;
  }
}
