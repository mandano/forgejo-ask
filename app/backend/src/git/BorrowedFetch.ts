import { join } from "node:path";
import type FileSystemInterface from "../files/FileSystemInterface";
import type LoggerInterface from "../logging/LoggerInterface";
import GitFailedError from "./GitFailedError";
import type GitRunnerInterface from "./GitRunnerInterface";

/**
 * Fetches into the repo cache while borrowing git objects from a local clone, so only the objects
 * the clone lacks come over the network. The clone is named to git through
 * `GIT_ALTERNATE_OBJECT_DIRECTORIES` for these two commands only, and `git repack -a -d` then
 * copies what was borrowed (as `git clone --dissociate` does). Afterwards the cache neither
 * depends on the clone nor points at it. Git only reads from the clone.
 */
export default class BorrowedFetch {
  public constructor(
    private readonly _git: GitRunnerInterface,
    private readonly _files: FileSystemInterface,
    private readonly _logger: LoggerInterface,
  ) {}

  /**
   * Fetches `refspec` from `origin` into the bare clone. Resolves `false` when anything failed;
   * the bare clone is then deleted, since it may lack objects, and the caller fetches as usual.
   */
  public async run(bare: string, localPath: string, refspec: string, env: Record<string, string>): Promise<boolean> {
    const borrowed = await this.tryBorrow(bare, localPath, refspec, env);
    if (!borrowed) {
      await this._files.remove(bare);
    }

    return borrowed;
  }

  private async tryBorrow(bare: string, localPath: string, refspec: string, env: Record<string, string>): Promise<boolean> {
    try {
      await this.borrow(bare, localPath, refspec, env);
      return true;
    } catch (error) {
      // GitFailedError names only the git command, so no path ends up in the log.
      const reason = error instanceof GitFailedError ? error.message : "an unexpected error";
      this._logger.error(`borrowing from a local clone failed with ${reason}; fetching from Forgejo instead`, BorrowedFetch.name);
      return false;
    }
  }

  private async borrow(bare: string, localPath: string, refspec: string, env: Record<string, string>): Promise<void> {
    const commonDir = await this._git.run(["-C", localPath, "rev-parse", "--path-format=absolute", "--git-common-dir"]);
    const borrowing = { ...env, GIT_ALTERNATE_OBJECT_DIRECTORIES: join(commonDir, "objects") };
    // Not shallow: the clone has the history, so only the missing objects are downloaded.
    await this._git.run(["-C", bare, "fetch", "--quiet", "--no-tags", "--no-auto-gc", "origin", refspec], borrowing);
    await this._git.run(["-C", bare, "repack", "-a", "-d", "-q"], borrowing);
  }
}
