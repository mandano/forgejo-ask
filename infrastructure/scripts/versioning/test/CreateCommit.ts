import GitCommand from "../src/GitCommand";
import WriteFiles from "./WriteFiles";

/**
 * Writes the given files (`undefined` deletes one) and commits everything on the current branch.
 * Returns the new commit's SHA.
 */
export default class CreateCommit {
  private readonly _writeFiles = new WriteFiles();

  public run(repository: string, message: string, files: Record<string, string | undefined>): string {
    this._writeFiles.run(repository, files);
    const git = new GitCommand(repository);
    git.run(["add", "--all"]);
    git.run(["commit", "--quiet", "--allow-empty", "--message", message]);
    const sha = git.run(["rev-parse", "HEAD"]);
    return sha.trim();
  }
}
