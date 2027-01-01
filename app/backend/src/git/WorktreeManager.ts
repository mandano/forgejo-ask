import type DataPaths from "../files/DataPaths";
import type FileSystemInterface from "../files/FileSystemInterface";
import type GitRunnerInterface from "./GitRunnerInterface";

/** Checks out commits of a cached repository as detached worktrees, and removes them again. */
export default class WorktreeManager {
  public constructor(
    private readonly _git: GitRunnerInterface,
    private readonly _files: FileSystemInterface,
    private readonly _paths: DataPaths,
  ) {}

  /** The worktree of `sha`, created when missing. The commit must already be fetched. */
  public async ensure(repo: string, sha: string): Promise<string> {
    const worktree = this._paths.worktreeDir(repo, sha);
    if (await this._files.exists(worktree)) {
      return worktree;
    }

    const bare = this._paths.repoDir(repo);
    await this._git.run(["-C", bare, "worktree", "prune"]);
    await this._git.run(["-C", bare, "worktree", "add", "--quiet", "--detach", worktree, sha]);
    return worktree;
  }

  public async exists(worktree: string): Promise<boolean> {
    const found = await this._files.exists(worktree);
    return found;
  }

  /** Deletes the checkout and git's record of it. */
  public async remove(repo: string, worktree: string): Promise<void> {
    await this._files.remove(worktree);
    const bare = this._paths.repoDir(repo);
    if (await this._files.exists(bare)) {
      await this._git.run(["-C", bare, "worktree", "prune"]);
    }
  }
}
