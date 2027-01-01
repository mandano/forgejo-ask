import childProcess from "node:child_process";
import type GitCommandInterface from "./GitCommandInterface";

/** Runs `git` without a shell inside the given directory. */
export default class GitCommand implements GitCommandInterface {
  private static readonly MAX_BUFFER_BYTES = 64 * 1024 * 1024;

  public constructor(private readonly _cwd: string) {}

  public run(args: string[]): string {
    return childProcess.execFileSync("git", args, {
      cwd: this._cwd,
      encoding: "utf8",
      maxBuffer: GitCommand.MAX_BUFFER_BYTES,
      stdio: ["ignore", "pipe", "pipe"],
    });
  }
}
