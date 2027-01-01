import type GitCommandInterface from "./GitCommandInterface";
import type NulSeparatedList from "./NulSeparatedList";

/**
 * Repository-relative paths changed between `base` and `after`. A renamed file is listed as a
 * deletion plus an addition, so the old path's workspace counts too.
 */
export default class ListChangedFiles {
  public constructor(
    private readonly _git: GitCommandInterface,
    private readonly _list: NulSeparatedList,
  ) {}

  public run(base: string, after: string): string[] {
    const output = this._git.run(["diff", "--name-only", "--no-renames", "-z", base, after]);
    return this._list.parse(output);
  }
}
