import type GitRunnerInterface from "../git/GitRunnerInterface";

/** Reads the URLs of a local repository's remotes. It only reads the repository's config. */
export default class GitRemoteReader {
  public constructor(private readonly _git: GitRunnerInterface) {}

  /** Empty when the folder has no remotes or isn't a repository git can read. */
  public async urls(folder: string): Promise<string[]> {
    const output = await this.tryRead(folder);
    const urls: string[] = [];
    for (const line of output.split("\n")) {
      const separator = line.indexOf(" ");
      if (separator > 0) {
        urls.push(line.slice(separator + 1));
      }
    }

    return urls;
  }

  /** `git config` fails when nothing matches, which means no remotes. */
  private async tryRead(folder: string): Promise<string> {
    try {
      return await this._git.run(["-C", folder, "config", "--get-regexp", "^remote\\..*\\.url$"]);
    } catch {
      return "";
    }
  }
}
