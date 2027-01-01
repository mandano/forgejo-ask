import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type AskTargetDto from "../request/AskTargetDto";
import type PageLocationDto from "../forgejo/PageLocationDto";
import type ThreadPresenceInterface from "../ui/ThreadPresenceInterface";
import type StoredThreadDto from "./StoredThreadDto";
import type ThreadDto from "./ThreadDto";
import type ThreadKey from "./ThreadKey";
import type ThreadModeRule from "./ThreadModeRule";
import ThreadSession from "./ThreadSession";
import type ThreadStoreInterface from "./ThreadStoreInterface";
import type ThreadTargetReader from "./ThreadTargetReader";

/** The threads of the PR, commit or viewed file on this page, addressed by target instead of storage key. */
export default class ThreadRepository implements ThreadPresenceInterface {
  public constructor(
    private readonly _store: ThreadStoreInterface,
    private readonly _keys: ThreadKey,
    private readonly _location: PageLocationDto,
    private readonly _clock: ClockInterface,
    private readonly _modeRule: ThreadModeRule,
    private readonly _targets: ThreadTargetReader,
  ) {}

  /** The stored thread, or a new empty one (not stored until it has an answer). */
  public open(target: AskTargetDto): ThreadDto {
    const stored = this.find(target);
    if (stored !== undefined) {
      return stored;
    }

    const updatedAt = this._clock.now().toISOString();
    return { filePath: target.filePath, line: target.line, turns: [], updatedAt };
  }

  /** The stored thread of the target, if there is one. */
  public find(target: AskTargetDto): ThreadDto | undefined {
    const key = this.keyOf(target);
    return this._store.load(key);
  }

  /** A session on the target's thread, stored or new. */
  public startSession(target: AskTargetDto): ThreadSession {
    const thread = this.open(target);
    return new ThreadSession(thread, this._clock, this._modeRule);
  }

  public save(target: AskTargetDto, thread: ThreadDto): void {
    const key = this.keyOf(target);
    this._store.save(key, thread);
  }

  public remove(target: AskTargetDto): void {
    const key = this.keyOf(target);
    this._store.remove(key);
  }

  public hasThread(target: AskTargetDto): boolean {
    return this.find(target) !== undefined;
  }

  /**
   * Moves a line thread to another line, or to or from its orphan key. Refused when there is no
   * thread at `from` or another thread already has `to`; the old key is deleted after the new one
   * is written, so the thread is never lost.
   */
  public move(from: AskTargetDto, to: AskTargetDto): boolean {
    const thread = this.find(from);
    if (thread === undefined || to.line === undefined || this.hasThread(to)) {
      return false;
    }

    const moved: ThreadDto = { ...thread, filePath: to.filePath, line: to.line };
    delete moved.orphaned;
    if (to.orphaned === true) {
      moved.orphaned = true;
    }

    this.save(to, moved);
    this.remove(from);
    return true;
  }

  /** Every stored thread on this page, oldest first. */
  public threads(): ThreadDto[] {
    const prefix = this._keys.prefix(this._location);
    const stored = this._store.list(prefix);
    stored.sort((a, b) => this.byAge(a, b));

    const threads: ThreadDto[] = [];
    for (const entry of stored) {
      if (this.isOnPage(entry.thread)) {
        threads.push(entry.thread);
      }
    }

    return threads;
  }

  /** Targets of every stored thread on this page, oldest first. */
  public targets(): AskTargetDto[] {
    const targets: AskTargetDto[] = [];
    for (const thread of this.threads()) {
      const target = this.targetOf(thread);
      targets.push(target);
    }

    return targets;
  }

  /** Leaves out the parts the thread doesn't have, so targets compare and print cleanly. */
  public targetOf(thread: ThreadDto): AskTargetDto {
    return this._targets.read(thread);
  }

  /** The storage key of the target's thread on this page. */
  public keyOf(target: AskTargetDto): string {
    return this._keys.build(this._location, target.filePath, target.line, target.orphaned === true);
  }

  /** A file view shows one file; the prefix of `a.ts` also matches the keys of a file named `a.ts:b`. */
  private isOnPage(thread: ThreadDto): boolean {
    return this._location.kind !== "file" || thread.filePath === this._location.path;
  }

  private byAge(a: StoredThreadDto, b: StoredThreadDto): number {
    return a.thread.updatedAt.localeCompare(b.thread.updatedAt);
  }
}
