import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type DataPaths from "../files/DataPaths";
import type FileSystemInterface from "../files/FileSystemInterface";
import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import type SessionRecordDto from "./SessionRecordDto";
import type SessionRecordGuard from "./SessionRecordGuard";

/**
 * One small JSON file per open agent session; it survives backend restarts until resolved, or
 * until `SessionExpiry` deletes it. Every save stamps the record's `lastUsedAt`.
 */
export default class SessionRegistry {
  public constructor(
    private readonly _files: FileSystemInterface,
    private readonly _paths: DataPaths,
    private readonly _guard: SessionRecordGuard,
    private readonly _clock: ClockInterface,
  ) {}

  public async find(sessionId: string): Promise<SessionRecordDto | undefined> {
    const path = this._paths.sessionFile(sessionId);
    const text = await this._files.readText(path);
    if (text === undefined) {
      return undefined;
    }

    const value = this.tryParse(text);
    return this._guard.check(value);
  }

  /** Saves the record with `lastUsedAt` set to now. */
  public async save(record: SessionRecordDto): Promise<void> {
    const path = this._paths.sessionFile(record.sessionId);
    const lastUsedAt = this._clock.now().toISOString();
    const stamped: SessionRecordDto = { ...record, lastUsedAt };
    const text = JSON.stringify(stamped);
    await this._files.writeText(path, text);
  }

  /** Records that the session answered a question now, so it doesn't expire. */
  public async touch(record: SessionRecordDto): Promise<void> {
    await this.save(record);
  }

  public async remove(sessionId: string): Promise<void> {
    const path = this._paths.sessionFile(sessionId);
    await this._files.remove(path);
  }

  /** Whether any open checkout session still reads this worktree. */
  public async isWorktreeInUse(worktree: string): Promise<boolean> {
    const records = await this.checkouts();
    return records.some((record) => record.worktree === worktree);
  }

  /** Whether any open checkout session still reads this repository's bare clone. Working-copy sessions don't use it. */
  public async isRepoInUse(repo: string): Promise<boolean> {
    const records = await this.checkouts();
    return records.some((record) => record.repo === repo);
  }

  private async checkouts(): Promise<CheckoutSessionRecordDto[]> {
    const records = await this.all();
    const checkouts: CheckoutSessionRecordDto[] = [];
    for (const record of records) {
      if (record.mode === "checkout") {
        checkouts.push(record);
      }
    }

    return checkouts;
  }

  /** Every readable record; a file that isn't a record is skipped. */
  public async all(): Promise<SessionRecordDto[]> {
    const folder = this._paths.sessionsDir();
    const names = await this._files.list(folder);
    const records: SessionRecordDto[] = [];
    for (const name of names) {
      const sessionId = name.replace(/\.json$/, "");
      const record = await this.find(sessionId);
      if (record !== undefined) {
        records.push(record);
      }
    }

    return records;
  }

  private tryParse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
