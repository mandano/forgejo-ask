import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type SessionCleanerInterface from "./SessionCleanerInterface";
import type SessionExpiryInterface from "./SessionExpiryInterface";
import type SessionRecordDto from "./SessionRecordDto";
import type SessionRegistry from "./SessionRegistry";

/**
 * Deletes agent sessions whose last question is older than the allowed days, the way resolving
 * does (`SessionCleaner`: transcript, record, worktree, and the clone unless it is kept). Resolving
 * is not the only way a session ends: a page left while the first answer completes, cleared browser
 * storage or another browser leave sessions no thread will ever resolve. A follow-up in an expired
 * thread starts a new session with the thread's history, so the conversation goes on.
 *
 * A record without a usable `lastUsedAt` (written before sessions expired) is stamped now, so it
 * expires the allowed days after the upgrade rather than at once.
 */
export default class SessionExpiry implements SessionExpiryInterface {
  private static readonly DAY_MS = 24 * 60 * 60 * 1000;

  public constructor(
    private readonly _registry: SessionRegistry,
    private readonly _cleaner: SessionCleanerInterface,
    private readonly _clock: ClockInterface,
    private readonly _days: number,
  ) {}

  public async sweep(): Promise<number> {
    const records = await this._registry.all();
    let deleted = 0;
    for (const record of records) {
      const removed = await this.sweepOne(record);
      if (removed) {
        deleted++;
      }
    }

    return deleted;
  }

  private async sweepOne(record: SessionRecordDto): Promise<boolean> {
    const lastUsed = this.lastUsed(record);
    if (lastUsed === undefined) {
      await this._registry.touch(record);
      return false;
    }

    if (!this.isDue(lastUsed)) {
      return false;
    }

    // Read again: a follow-up may have used the session since the list was read.
    const current = await this._registry.find(record.sessionId);
    const currentLastUsed = current === undefined ? undefined : this.lastUsed(current);
    if (currentLastUsed === undefined || !this.isDue(currentLastUsed)) {
      return false;
    }

    await this._cleaner.clean(record.sessionId);
    return true;
  }

  private lastUsed(record: SessionRecordDto): number | undefined {
    if (record.lastUsedAt === undefined) {
      return undefined;
    }

    const time = Date.parse(record.lastUsedAt);
    return Number.isNaN(time) ? undefined : time;
  }

  private isDue(lastUsed: number): boolean {
    const now = this._clock.now().getTime();
    return now - lastUsed >= this._days * SessionExpiry.DAY_MS;
  }
}
