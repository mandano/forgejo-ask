import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type KeyedLock from "../files/KeyedLock";
import ForgejoInstances from "../forgejo/ForgejoInstances";
import type RepoCache from "../git/RepoCache";
import type RepoCacheIndex from "../git/RepoCacheIndex";
import type RepoCacheRecordDto from "../git/RepoCacheRecordDto";
import type SessionRegistry from "../sessions/SessionRegistry";
import type RepoCacheExpiryInterface from "./RepoCacheExpiryInterface";

/**
 * Deletes cached clones no open session reads that are either not kept (left by a failed fetch or
 * a crash) or kept but unused for longer than the allowed days. A clone from before the backend
 * could serve several Forgejo instances doesn't say which one it came from, so nothing finds it
 * any more; it is deleted too, kept or not.
 */
export default class RepoCacheExpiry implements RepoCacheExpiryInterface {
  private static readonly DAY_MS = 24 * 60 * 60 * 1000;

  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _repos: RepoCache,
    private readonly _index: RepoCacheIndex,
    private readonly _lock: KeyedLock,
    private readonly _clock: ClockInterface,
    private readonly _days: number,
  ) {}

  /** Resolves with the number of clones deleted. */
  public async sweep(): Promise<number> {
    const records = await this._index.all();
    let deleted = 0;
    for (const record of records) {
      const removed = await this._lock.run(record.repo, () => this.sweepOne(record.repo));
      if (removed) {
        deleted++;
      }
    }

    return deleted;
  }

  /** Reads the record again under the lock: a question may have used the repository meanwhile. */
  private async sweepOne(repo: string): Promise<boolean> {
    const record = await this._index.find(repo);
    if (record === undefined || !this.isDue(record)) {
      return false;
    }

    if (await this._registry.isRepoInUse(repo)) {
      return false;
    }

    await this._repos.remove(repo);
    return true;
  }

  private isDue(record: RepoCacheRecordDto): boolean {
    if (!record.keep || !ForgejoInstances.isQualified(record.repo)) {
      return true;
    }

    const lastUsed = Date.parse(record.lastUsedAt);
    if (Number.isNaN(lastUsed)) {
      return true;
    }

    const now = this._clock.now().getTime();
    return now - lastUsed >= this._days * RepoCacheExpiry.DAY_MS;
  }
}
