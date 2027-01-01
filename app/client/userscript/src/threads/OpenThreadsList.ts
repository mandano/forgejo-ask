import type ListedThreadDto from "./ListedThreadDto";
import type ResolveQueueInterface from "./ResolveQueueInterface";
import ThreadKey from "./ThreadKey";
import type ThreadScopeParser from "./ThreadScopeParser";
import type ThreadStoreInterface from "./ThreadStoreInterface";

/**
 * Every thread in this browser, whatever page it was asked on. Resolving one here, or all of them,
 * works like Resolve in the panel: the browser copy goes, and the backend session is queued for deletion.
 */
export default class OpenThreadsList {
  public constructor(
    private readonly _store: ThreadStoreInterface,
    private readonly _scopes: ThreadScopeParser,
    private readonly _resolves: ResolveQueueInterface,
  ) {}

  /** The readable threads whose page is known, the latest change first. */
  public threads(): ListedThreadDto[] {
    const stored = this._store.list(ThreadKey.NAMESPACE);
    const listed: ListedThreadDto[] = [];
    for (const entry of stored) {
      const scope = this._scopes.parse(entry.key);
      if (scope !== undefined) {
        listed.push({ key: entry.key, scope, thread: entry.thread });
      }
    }

    listed.sort((a, b) => this.byLatest(a, b));
    return listed;
  }

  /** Deletes one thread and queues its backend session. Returns the deleted keys. */
  public resolve(key: string): string[] {
    const sessionId = this.remove(key);
    if (sessionId !== undefined) {
      void this._resolves.add(sessionId);
    }

    return [key];
  }

  /**
   * Deletes every `forgejo-ask:` entry, including ones that can't be read as threads, since those
   * may hold conversation text too. Returns the deleted keys.
   */
  public clearAll(): string[] {
    const keys = this._store.keys(ThreadKey.NAMESPACE);
    const sessionIds: string[] = [];
    for (const key of keys) {
      const sessionId = this.remove(key);
      if (sessionId !== undefined) {
        sessionIds.push(sessionId);
      }
    }

    void this.queue(sessionIds);
    return keys;
  }

  /** One at a time, so clearing many threads doesn't send a burst of requests to the backend. */
  private async queue(sessionIds: string[]): Promise<void> {
    for (const sessionId of sessionIds) {
      await this._resolves.add(sessionId);
    }
  }

  /** Returns the removed thread's backend session, if it had one. */
  private remove(key: string): string | undefined {
    const thread = this._store.load(key);
    this._store.remove(key);
    return thread?.sessionId;
  }

  private byLatest(a: ListedThreadDto, b: ListedThreadDto): number {
    return b.thread.updatedAt.localeCompare(a.thread.updatedAt);
  }
}
