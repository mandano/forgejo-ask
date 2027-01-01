import type StorageAreaApi from "../browser/StorageAreaApi";
import type SiteStoreInterface from "../sites/SiteStoreInterface";

/**
 * The extension's private storage behind the synchronous contract the userscript's code expects:
 * `load()` copies every value into memory, reads come from the copy and writes go to both. A change
 * made in another tab updates the copy. Before `load()` has finished, every value is missing.
 */
export default class ExtensionValueStore implements SiteStoreInterface {
  private readonly _values = new Map<string, unknown>();
  /** How often each key was written here, to tell when a value read from storage is outdated. */
  private readonly _writeCounts = new Map<string, number>();
  private _writes: Promise<void> = Promise.resolve();

  public constructor(private readonly _area: StorageAreaApi) {}

  /** Call it once, before anything reads. Rejects when the storage can't be read. */
  public async load(): Promise<void> {
    // Listening first, so no change falls between the read and the listener.
    this._area.onChanged.addListener((changes) => this.onChanged(changes));
    await this.read();
  }

  /**
   * Copies every stored value anew, without listening for later changes. For the background, which only
   * reads, whenever it has something to do. It would drop a write of this store that is still under way.
   */
  public async read(): Promise<void> {
    const stored = await this._area.get(null);
    this._values.clear();
    for (const [key, value] of Object.entries(stored)) {
      this._values.set(key, value);
    }
  }

  public get(key: string): unknown {
    return this._values.get(key);
  }

  public keys(): string[] {
    return [...this._values.keys()];
  }

  public set(key: string, value: string): void {
    this._values.set(key, value);
    this.countWrite(key);
    const written = this.trySet(key, value);
    this.track(key, written);
  }

  public remove(key: string): void {
    this._values.delete(key);
    this.countWrite(key);
    const removed = this.tryRemove(key);
    this.track(key, removed);
  }

  /** Resolves when every write so far has reached the storage, for a caller about to leave the page. */
  public settled(): Promise<void> {
    return this._writes;
  }

  /**
   * Reads the keys again instead of taking the new values from the event: the event also reports
   * this page's own writes, and late, so its value can be older than the copy's.
   */
  private onChanged(changes: Record<string, unknown>): void {
    for (const key of Object.keys(changes)) {
      void this.refresh(key);
    }
  }

  private track(key: string, write: Promise<boolean>): void {
    const finished = this.finish(key, write);
    const all = Promise.all([this._writes, finished]);
    this._writes = all.then(function () {});
  }

  /** After a failed write, the copy goes back to what is stored, so nothing looks saved that isn't. */
  private async finish(key: string, write: Promise<boolean>): Promise<void> {
    const succeeded = await write;
    if (!succeeded) {
      await this.refresh(key);
    }
  }

  private async refresh(key: string): Promise<void> {
    const writeCount = this._writeCounts.get(key);
    const stored = await this.tryGet(key);
    const isOutdated = this._writeCounts.get(key) !== writeCount;
    if (stored === undefined || isOutdated) {
      return;
    }

    if (Object.hasOwn(stored, key)) {
      this._values.set(key, stored[key]);
    } else {
      this._values.delete(key);
    }
  }

  private countWrite(key: string): void {
    const count = this._writeCounts.get(key) ?? 0;
    this._writeCounts.set(key, count + 1);
  }

  private async tryGet(key: string): Promise<Record<string, unknown> | undefined> {
    try {
      return await this._area.get(key);
    } catch {
      return undefined;
    }
  }

  private async trySet(key: string, value: string): Promise<boolean> {
    try {
      await this._area.set({ [key]: value });
      return true;
    } catch {
      return false;
    }
  }

  private async tryRemove(key: string): Promise<boolean> {
    try {
      await this._area.remove(key);
      return true;
    } catch {
      return false;
    }
  }
}
