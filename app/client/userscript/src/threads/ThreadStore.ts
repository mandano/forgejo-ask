import type StorageInterface from "../storage/StorageInterface";
import type StoredThreadDto from "./StoredThreadDto";
import type ThreadDto from "./ThreadDto";
import type ThreadGuard from "./ThreadGuard";
import type ThreadStoreInterface from "./ThreadStoreInterface";

/** Keeps threads as JSON in key/value storage. Unreadable entries count as no thread. */
export default class ThreadStore implements ThreadStoreInterface {
  public constructor(
    private readonly _storage: StorageInterface,
    private readonly _guard: ThreadGuard,
  ) {}

  public load(key: string): ThreadDto | undefined {
    const text = this._storage.get(key);
    if (text === undefined) {
      return undefined;
    }

    const value = this.tryParse(text);
    return this._guard.check(value);
  }

  public save(key: string, thread: ThreadDto): void {
    const text = JSON.stringify(thread);
    this._storage.set(key, text);
  }

  public remove(key: string): void {
    this._storage.remove(key);
  }

  public list(prefix: string): StoredThreadDto[] {
    const threads: StoredThreadDto[] = [];
    for (const key of this.keys(prefix)) {
      const thread = this.load(key);
      if (thread !== undefined) {
        threads.push({ key, thread });
      }
    }

    return threads;
  }

  public keys(prefix: string): string[] {
    const keys = this._storage.keys();
    return keys.filter((key) => key.startsWith(prefix));
  }

  private tryParse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
