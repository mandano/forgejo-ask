import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type KeyedLock from "../files/KeyedLock";
import type RepoCache from "../git/RepoCache";
import type RepoCacheIndex from "../git/RepoCacheIndex";
import type SessionRegistry from "../sessions/SessionRegistry";
import type RepoCacheClearerInterface from "./RepoCacheClearerInterface";

type Outcome = "deleted" | "in-use" | "none";

/**
 * Deletes cached clones on request. A clone an open session reads is not deleted, so its thread
 * keeps working; it is no longer kept either, so it goes when the last thread on it is resolved.
 */
export default class RepoCacheClearer implements RepoCacheClearerInterface {
  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _repos: RepoCache,
    private readonly _index: RepoCacheIndex,
    private readonly _lock: KeyedLock,
  ) {}

  public async clear(repo: string): Promise<CacheClearResultDto> {
    const outcome = await this._lock.run(repo, () => this.clearOne(repo));
    return this.count([outcome]);
  }

  public async clearAll(): Promise<CacheClearResultDto> {
    const records = await this._index.all();
    const outcomes: Outcome[] = [];
    for (const record of records) {
      const outcome = await this._lock.run(record.repo, () => this.clearOne(record.repo));
      outcomes.push(outcome);
    }

    return this.count(outcomes);
  }

  private async clearOne(repo: string): Promise<Outcome> {
    if (await this._registry.isRepoInUse(repo)) {
      await this.stopKeeping(repo);
      return "in-use";
    }

    if (!(await this._repos.isCached(repo))) {
      return "none";
    }

    await this._repos.remove(repo);
    return "deleted";
  }

  private async stopKeeping(repo: string): Promise<void> {
    const record = await this._index.find(repo);
    if (record !== undefined && record.keep) {
      await this._index.save({ ...record, keep: false });
    }
  }

  private count(outcomes: Outcome[]): CacheClearResultDto {
    const result: CacheClearResultDto = { deleted: 0, inUse: 0 };
    for (const outcome of outcomes) {
      if (outcome === "deleted") {
        result.deleted++;
      } else if (outcome === "in-use") {
        result.inUse++;
      }
    }

    return result;
  }
}
