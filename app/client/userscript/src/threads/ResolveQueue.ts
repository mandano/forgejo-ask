import type ResolveClientInterface from "../backend/ResolveClientInterface";
import type StorageInterface from "../storage/StorageInterface";
import type ResolveQueueInterface from "./ResolveQueueInterface";

/**
 * Backend sessions waiting for deletion, kept in `localStorage` as `forgejo-ask-resolve:{sessionId}`
 * until the backend confirms. So a resolve made while the backend is down is retried on the next page
 * load instead of leaving the conversation on disk. The namespace doesn't start with the thread
 * namespace `forgejo-ask:`, so these entries never count as threads.
 */
export default class ResolveQueue implements ResolveQueueInterface {
  public static readonly NAMESPACE = "forgejo-ask-resolve:";

  public constructor(
    private readonly _storage: StorageInterface,
    private readonly _client: ResolveClientInterface,
  ) {}

  public async add(sessionId: string): Promise<void> {
    const key = `${ResolveQueue.NAMESPACE}${sessionId}`;
    this._storage.set(key, "");
    await this.send(key);
  }

  public async flush(): Promise<void> {
    const keys = this.pendingKeys();
    for (const key of keys) {
      await this.send(key);
    }
  }

  private pendingKeys(): string[] {
    const pending: string[] = [];
    for (const key of this._storage.keys()) {
      if (key.startsWith(ResolveQueue.NAMESPACE) && key.length > ResolveQueue.NAMESPACE.length) {
        pending.push(key);
      }
    }

    return pending;
  }

  private async send(key: string): Promise<void> {
    const sessionId = key.slice(ResolveQueue.NAMESPACE.length);
    const deleted = await this._client.resolve(sessionId);
    if (deleted) {
      this._storage.remove(key);
    }
  }
}
