import type DataPaths from "../files/DataPaths";
import type FileSystemInterface from "../files/FileSystemInterface";
import type ForgejoInstances from "../forgejo/ForgejoInstances";
import type BorrowedFetch from "./BorrowedFetch";
import type GitAuth from "./GitAuth";
import type GitRunnerInterface from "./GitRunnerInterface";
import type RepoCacheIndex from "./RepoCacheIndex";

/**
 * One bare repository per Forgejo repository, named by its key (`ForgejoInstances.keyOf`). It fetches only the commit asked about: a PR's head
 * (`refs/pull/N/head`) or a commit by its sha, never every branch: shallow, or with the objects of
 * a local clone. Each goes into its own `refs/forgejo-ask/…` ref. Once no
 * open session reads the repository it is deleted, unless the reviewer chose to keep it; a kept
 * clone stays until it expires or is cleared.
 */
export default class RepoCache {
  public constructor(
    private readonly _git: GitRunnerInterface,
    private readonly _files: FileSystemInterface,
    private readonly _paths: DataPaths,
    private readonly _auth: GitAuth,
    private readonly _borrowed: BorrowedFetch,
    private readonly _index: RepoCacheIndex,
    private readonly _instances: ForgejoInstances,
  ) {}

  /**
   * Records a new session on the repository and whether its clone is kept. Call it before the
   * fetch, so a clone left by a failed fetch has a record and gets cleaned up.
   */
  public async markUsed(repo: string, keep: boolean): Promise<void> {
    await this._index.markUsed(repo, keep);
  }

  /** Whether there is a clone or a record of the repository. */
  public async isCached(repo: string): Promise<boolean> {
    const bare = this._paths.repoDir(repo);
    const record = await this._index.find(repo);
    return record !== undefined || (await this._files.exists(bare));
  }

  /**
   * Fetches the PR head and resolves with its commit sha. `repo` is the repository's key.
   * With `localPath`, a local clone of the repository, its objects are borrowed; if that fails,
   * the PR head is fetched from Forgejo alone.
   */
  public async fetchPullHead(repo: string, pr: number, localPath?: string): Promise<string> {
    const ref = `refs/forgejo-ask/pull/${pr}`;
    return this.fetch(repo, `+refs/pull/${pr}/head:${ref}`, ref, localPath);
  }

  /**
   * Fetches a commit by its full sha and resolves with it. Forgejo serves any commit it still has,
   * also one no branch or tag names; an unknown sha rejects (`not our ref`). `repo` is
   * the repository's key, `sha` a validated full sha. `localPath` as for `fetchPullHead`.
   */
  public async fetchCommit(repo: string, sha: string, localPath?: string): Promise<string> {
    const ref = `refs/forgejo-ask/commit/${sha}`;
    return this.fetch(repo, `+${sha}:${ref}`, ref, localPath);
  }

  /**
   * Call it once no open session reads the repository. A kept clone stays, and its expiry starts
   * again from now; any other clone is deleted.
   */
  public async release(repo: string): Promise<void> {
    const record = await this._index.find(repo);
    if (record !== undefined && record.keep) {
      await this._index.markUsed(repo, true);
      return;
    }

    await this.remove(repo);
  }

  /** Deletes the bare clone, then its record; the next fetch starts a new one. */
  public async remove(repo: string): Promise<void> {
    const bare = this._paths.repoDir(repo);
    await this._files.remove(bare);
    await this._index.remove(repo);
  }

  /** Fetches `refspec` into `ref`, shallow or borrowing from `localPath`, and resolves with the commit `ref` points at. */
  private async fetch(repo: string, refspec: string, ref: string, localPath: string | undefined): Promise<string> {
    const bare = this._paths.repoDir(repo);
    await this.ensureBare(bare, repo);

    const env = this._auth.env();
    const borrowed = localPath !== undefined && (await this._borrowed.run(bare, localPath, refspec, env));
    if (!borrowed) {
      await this.ensureBare(bare, repo);
      await this._git.run(["-C", bare, "fetch", "--quiet", "--no-tags", "--depth=1", "origin", refspec], env);
    }

    return this._git.run(["-C", bare, "rev-parse", "--verify", `${ref}^{commit}`]);
  }

  private async ensureBare(bare: string, repo: string): Promise<void> {
    const head = `${bare}/HEAD`;
    if (await this._files.exists(head)) {
      return;
    }

    const url = this._instances.cloneUrl(repo);
    await this._git.run(["init", "--quiet", "--bare", bare]);
    await this._git.run(["-C", bare, "remote", "add", "origin", url]);
  }
}
