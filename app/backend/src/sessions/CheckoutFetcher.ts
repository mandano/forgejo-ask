import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import GitFailedError from "../git/GitFailedError";
import type RepoCache from "../git/RepoCache";
import type LocalRepoFinderInterface from "../local/LocalRepoFinderInterface";
import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import SessionUnavailableError from "./SessionUnavailableError";

/**
 * Fetches the commit a `checkout` session reads into the repo cache: a PR's head, or the sha a
 * commit page or file view sent. A file view on a branch or tag is fetched by the page's sha, so
 * the agent reads the code the page showed even when the branch has moved since. Forgejo serves
 * any commit it still has. A failed fetch of a sha (the commit is gone after a force push and
 * `git gc`, or the token can't read the repository) becomes an error shown to the reviewer.
 */
export default class CheckoutFetcher {
  public constructor(
    private readonly _repos: RepoCache,
    private readonly _localRepos: LocalRepoFinderInterface,
  ) {}

  /**
   * A new session: records whether the repository's clone is kept, then fetches the target's
   * commit, borrowing objects from the request's local clone if it names one. Resolves with the sha.
   */
  public async fetchFor(request: AskRequestDto): Promise<string> {
    const localPath = await this.localPath(request);
    const keep = request.keepRepoCache === true;
    await this._repos.markUsed(request.repo, keep);

    const target = request.target;
    if (target.kind === "pr") {
      return this._repos.fetchPullHead(request.repo, target.pr, localPath);
    }

    return this.fetchCommit(request.repo, target.sha, localPath);
  }

  /** Fetches a session's commit again, after its worktree was removed. */
  public async fetchAgain(record: CheckoutSessionRecordDto): Promise<void> {
    if (record.target.kind === "pr") {
      await this._repos.fetchPullHead(record.repo, record.target.pr);
      return;
    }

    await this.fetchCommit(record.repo, record.sha, undefined);
  }

  private async fetchCommit(repo: string, sha: string, localPath: string | undefined): Promise<string> {
    try {
      return await this._repos.fetchCommit(repo, sha, localPath);
    } catch (error) {
      if (error instanceof GitFailedError) {
        throw new SessionUnavailableError(
          `The backend could not fetch commit ${sha} from Forgejo. It may be gone after a force push; reload the page and ask again. If it persists, check the backend's Forgejo token.`,
        );
      }
      throw error;
    }
  }

  /** The local clone to borrow objects from; an id that no longer resolves means none. */
  private async localPath(request: AskRequestDto): Promise<string | undefined> {
    if (request.localRepoId === undefined) {
      return undefined;
    }

    const path = await this._localRepos.pathOf(request.repo, request.localRepoId);
    return path;
  }
}
