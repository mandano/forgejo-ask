import ThreadKey from "userscript/threads/ThreadKey";
import type SiteList from "../sites/SiteList";

/**
 * The page's `localStorage`, which takes no thread while the site isn't added and trusted. A page that
 * was open when the site was removed may still receive an answer. Stored after the purge, it would stay
 * for good, since the script never runs there again.
 */
export default class SiteStorage implements Storage {
  [name: string]: unknown;

  public constructor(
    private readonly _storage: Storage,
    private readonly _sites: SiteList,
    private readonly _origin: string,
  ) {}

  public get length(): number {
    return this._storage.length;
  }

  public clear(): void {
    this._storage.clear();
  }

  public getItem(key: string): string | null {
    return this._storage.getItem(key);
  }

  public key(index: number): string | null {
    return this._storage.key(index);
  }

  public removeItem(key: string): void {
    this._storage.removeItem(key);
  }

  public setItem(key: string, value: string): void {
    if (!key.startsWith(ThreadKey.NAMESPACE) || this.takesThreads()) {
      this._storage.setItem(key, value);
    }
  }

  private takesThreads(): boolean {
    return this._sites.isAdded(this._origin) && this._sites.state(this._origin) === "trusted";
  }
}
