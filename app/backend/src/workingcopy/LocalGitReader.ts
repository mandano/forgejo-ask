import type GitRunnerInterface from "../git/GitRunnerInterface";

/**
 * Runs read-only git commands in the reviewer's working copy without writing to it:
 * `GIT_OPTIONAL_LOCKS=0` stops `git status` from refreshing the index, and `core.fsmonitor` is
 * switched off so no monitor hook from the folder's config runs.
 */
export default class LocalGitReader {
  private static readonly ENV = { GIT_OPTIONAL_LOCKS: "0" };

  public constructor(private readonly _git: GitRunnerInterface) {}

  public async run(folder: string, args: string[]): Promise<string> {
    const output = await this._git.run(["-C", folder, "-c", "core.fsmonitor=false", ...args], LocalGitReader.ENV);
    return output;
  }
}
