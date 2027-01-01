import type GitCommandInterface from "./GitCommandInterface";
import type NulSeparatedList from "./NulSeparatedList";

/**
 * Repository-relative paths whose working-tree state differs from `HEAD`: staged and unstaged
 * changes, deletions, and untracked files that aren't ignored.
 */
export default class ListUncommittedFiles {
  public constructor(
    private readonly _git: GitCommandInterface,
    private readonly _list: NulSeparatedList,
  ) {}

  public run(): string[] {
    const trackedOutput = this._git.run(["diff", "--name-only", "--no-renames", "-z", "HEAD"]);
    const untrackedOutput = this._git.run(["ls-files", "--others", "--exclude-standard", "-z"]);
    const tracked = this._list.parse(trackedOutput);
    const untracked = this._list.parse(untrackedOutput);
    return [...tracked, ...untracked];
  }
}
