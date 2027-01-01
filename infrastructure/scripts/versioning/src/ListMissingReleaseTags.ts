import type GitCommandInterface from "./GitCommandInterface";
import type ReadReleaseTag from "./ReadReleaseTag";
import type Workspace from "./Workspace";

/**
 * Release tags that should exist for the workspaces' current versions but don't. `changeset tag`
 * exits 0 even when it couldn't create a tag, so the callers check its
 * result with this instead.
 */
export default class ListMissingReleaseTags {
  public constructor(
    private readonly _workspaces: Workspace[],
    private readonly _readReleaseTag: ReadReleaseTag,
    private readonly _git: GitCommandInterface,
  ) {}

  public run(): string[] {
    const tagList = this._git.run(["tag", "--list"]);
    const lines = tagList.split("\n");
    const existing = new Set(lines);
    const missing: string[] = [];

    for (const workspace of this._workspaces) {
      const tag = this._readReleaseTag.run(workspace);
      if (tag !== undefined && !existing.has(tag)) {
        missing.push(tag);
      }
    }

    return missing;
  }
}
