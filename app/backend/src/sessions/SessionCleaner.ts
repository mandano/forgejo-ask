import type TranscriptStoreInterface from "../agent/TranscriptStoreInterface";
import type KeyedLock from "../files/KeyedLock";
import type RepoCache from "../git/RepoCache";
import type WorktreeManager from "../git/WorktreeManager";
import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import type SessionCleanerInterface from "./SessionCleanerInterface";
import type SessionRegistry from "./SessionRegistry";

/**
 * Resolving a thread deletes its transcript (with Claude Code's whole config folder for the
 * session), then its session record. For a checkout session it then deletes the worktree once no
 * other open session reads it, and the repository's bare clone once no open session reads that
 * repository, unless the clone is kept (it then expires later). A record of the removed
 * `working-copy` mode has nothing else: its folder was the reviewer's and is never touched.
 * Without a record nothing is touched, so a made-up id can't delete anything.
 */
export default class SessionCleaner implements SessionCleanerInterface {
  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _transcripts: TranscriptStoreInterface,
    private readonly _worktrees: WorktreeManager,
    private readonly _repos: RepoCache,
    private readonly _lock: KeyedLock,
  ) {}

  public async clean(sessionId: string): Promise<void> {
    const record = await this._registry.find(sessionId);
    if (record === undefined) {
      return;
    }

    await this._transcripts.remove(sessionId);
    if (record.mode !== "checkout") {
      await this._registry.remove(sessionId);
      return;
    }

    await this._lock.run(record.repo, () => this.release(record));
  }

  private async release(record: CheckoutSessionRecordDto): Promise<void> {
    await this._registry.remove(record.sessionId);
    if (!(await this._registry.isWorktreeInUse(record.worktree))) {
      await this._worktrees.remove(record.repo, record.worktree);
    }

    if (!(await this._registry.isRepoInUse(record.repo))) {
      await this._repos.release(record.repo);
    }
  }
}
