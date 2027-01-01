import { execFile } from "node:child_process";
import { promisify } from "node:util";
import GitFailedError from "./GitFailedError";
import type GitRunnerInterface from "./GitRunnerInterface";

const execFileAsync = promisify(execFile);

/**
 * Runs `git` without a shell. It never prompts for credentials and ignores the user's and the
 * system's git config, so a checkout behaves the same on every machine.
 */
export default class GitRunner implements GitRunnerInterface {
  private static readonly MAX_OUTPUT_BYTES = 16 * 1024 * 1024;

  public constructor(private readonly _baseEnv: Record<string, string | undefined>) {}

  public async run(args: string[], env: Record<string, string> = {}): Promise<string> {
    const fullEnv = {
      ...this._baseEnv,
      GIT_TERMINAL_PROMPT: "0",
      GIT_CONFIG_NOSYSTEM: "1",
      GIT_CONFIG_GLOBAL: "/dev/null",
      ...env,
    };
    const command = this.commandName(args);
    const stdout = await this.tryExec(args, fullEnv, command);
    return stdout.trim();
  }

  private async tryExec(args: string[], env: Record<string, string | undefined>, command: string): Promise<string> {
    try {
      return (await execFileAsync("git", args, { env, maxBuffer: GitRunner.MAX_OUTPUT_BYTES })).stdout;
    } catch {
      throw new GitFailedError(`git ${command} failed`);
    }
  }

  /** The subcommand, skipping global options such as `-C <dir>` and `-c <name>=<value>`. */
  private commandName(args: string[]): string {
    for (let index = 0; index < args.length; index++) {
      const arg = args[index] ?? "";
      if (arg === "-C" || arg === "-c") {
        index++;
      } else if (!arg.startsWith("-")) {
        return arg;
      }
    }

    return "";
  }
}
