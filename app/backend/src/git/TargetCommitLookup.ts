import type TargetDto from "@forgejo-ask/shared/TargetDto";
import type PullHeadLookup from "./PullHeadLookup";

/**
 * The commit a question is about: a PR's current head, looked up on Forgejo, or the sha a commit
 * page or file view sent. Fetches and stores nothing.
 */
export default class TargetCommitLookup {
  public constructor(private readonly _pullHeads: PullHeadLookup) {}

  /** `undefined` when a PR head can't be looked up. `repo` is the repository's key. */
  public async sha(repo: string, target: TargetDto): Promise<string | undefined> {
    if (target.kind === "pr") {
      return this._pullHeads.sha(repo, target.pr);
    }

    return target.sha;
  }
}
