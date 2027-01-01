import type StorageAreaApi from "../../src/browser/StorageAreaApi";

/**
 * `chrome.storage.local` in memory. As in the browser, calls take effect in order and answer later,
 * and change events also reach the page that wrote. Events wait for `deliver()`, so a test decides
 * how late they come. While `failing` is true, writes reject.
 */
export default class StorageArea implements StorageAreaApi {
  public readonly values = new Map<string, unknown>();
  public failing = false;
  private readonly _listeners: ((changes: Record<string, unknown>) => void)[] = [];
  private readonly _events: Record<string, unknown>[] = [];

  public readonly onChanged = {
    addListener: (listener: (changes: Record<string, unknown>) => void): void => this.addListener(listener),
  };

  public get(key: string | null): Promise<Record<string, unknown>> {
    const entries = [...this.values].filter(([name]) => key === null || name === key);
    const found = Object.fromEntries(entries);
    return this.later(found);
  }

  public set(items: Record<string, unknown>): Promise<void> {
    if (this.failing) {
      return Promise.reject(new Error("QUOTA_BYTES quota exceeded"));
    }

    for (const [key, value] of Object.entries(items)) {
      const oldValue = this.values.get(key);
      this.values.set(key, value);
      this._events.push({ [key]: { oldValue, newValue: value } });
    }

    return this.later(undefined);
  }

  public remove(key: string): Promise<void> {
    if (this.failing) {
      return Promise.reject(new Error("Extension context invalidated."));
    }

    const oldValue = this.values.get(key);
    this.values.delete(key);
    this._events.push({ [key]: { oldValue } });
    return this.later(undefined);
  }

  /** Sends the oldest waiting change event. */
  public deliver(): void {
    const changes = this._events.shift();
    if (changes === undefined) {
      throw new Error("No change event is waiting");
    }

    for (const listener of this._listeners) {
      listener(changes);
    }
  }

  private addListener(listener: (changes: Record<string, unknown>) => void): void {
    this._listeners.push(listener);
  }

  private later<T>(result: T): Promise<T> {
    return new Promise((resolve) => setImmediate(resolve, result));
  }
}
