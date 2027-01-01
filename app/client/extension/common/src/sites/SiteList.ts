import type OriginList from "userscript/trust/OriginList";
import type SiteState from "./SiteState";
import type SiteStoreInterface from "./SiteStoreInterface";

/**
 * The sites the user added on the options page. Adding one also trusts it. A removed site stays among
 * the script's sites until the next visit there, since only a page of that site can delete its threads.
 *
 * Every site has its own key, `added` or `leaving`: the options page and the pages of several sites
 * write at the same time, and with one shared list the last write would undo the others.
 */
export default class SiteList {
  public static readonly NAMESPACE = "site:";
  private static readonly ADDED = "added";
  private static readonly LEAVING = "leaving";

  /** `_trusted` and `_off` are the lists of the userscript's `SiteTrust`. */
  public constructor(
    private readonly _values: SiteStoreInterface,
    private readonly _trusted: OriginList,
    private readonly _off: OriginList,
  ) {}

  /** The site a storage key belongs to, or `undefined` for any other key. */
  public static originOf(key: string): string | undefined {
    return key.startsWith(SiteList.NAMESPACE) ? key.slice(SiteList.NAMESPACE.length) : undefined;
  }

  public get added(): string[] {
    return this.withValue(SiteList.ADDED);
  }

  /** Removed sites whose threads aren't deleted yet. */
  public get leaving(): string[] {
    return this.withValue(SiteList.LEAVING);
  }

  /** Where the content script has to run. */
  public get scriptOrigins(): string[] {
    return [...this.added, ...this.leaving];
  }

  public isAdded(origin: string): boolean {
    return this._values.get(SiteList.NAMESPACE + origin) === SiteList.ADDED;
  }

  public isLeaving(origin: string): boolean {
    return this._values.get(SiteList.NAMESPACE + origin) === SiteList.LEAVING;
  }

  public state(origin: string): SiteState {
    if (this._off.has(origin)) {
      return "off";
    }

    return this._trusted.has(origin) ? "trusted" : "untrusted";
  }

  /** Adding a site again before the next visit there takes its removal back, so its threads stay. */
  public add(origin: string): void {
    this._off.remove(origin);
    this._trusted.add(origin);
    this._values.set(SiteList.NAMESPACE + origin, SiteList.ADDED);
  }

  public remove(origin: string): void {
    this._values.set(SiteList.NAMESPACE + origin, SiteList.LEAVING);
    this._trusted.remove(origin);
    this._off.remove(origin);
  }

  /** Call it once a leaving site's threads are deleted. */
  public forget(origin: string): void {
    this._values.remove(SiteList.NAMESPACE + origin);
  }

  private withValue(value: string): string[] {
    const keys = this._values.keys();
    const origins: string[] = [];
    for (const key of keys) {
      const origin = SiteList.originOf(key);
      if (origin !== undefined && URL.canParse(origin) && this._values.get(key) === value) {
        origins.push(origin);
      }
    }

    return origins.sort();
  }
}
