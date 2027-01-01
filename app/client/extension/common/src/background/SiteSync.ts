import type LifecycleApi from "../browser/LifecycleApi";
import type StorageAreaApi from "../browser/StorageAreaApi";
import SiteList from "../sites/SiteList";
import type SitePermissions from "../sites/SitePermissions";
import type SiteScripts from "../sites/SiteScripts";
import type ExtensionValueStore from "../storage/ExtensionValueStore";

/**
 * Runs in the background and brings the content script and the permissions in line with the stored
 * site list: when the list changes, and when the browser starts or the extension is installed or updated.
 */
export default class SiteSync {
  private _last: Promise<void> = Promise.resolve();

  public constructor(
    private readonly _values: ExtensionValueStore,
    private readonly _sites: SiteList,
    private readonly _scripts: SiteScripts,
    private readonly _permissions: SitePermissions,
  ) {}

  /** Call it while the background script loads: a stopped background is only woken for listeners added then. */
  public start(lifecycle: LifecycleApi, area: StorageAreaApi): void {
    lifecycle.onInstalled.addListener(() => this.schedule([]));
    lifecycle.onStartup.addListener(() => this.schedule([]));
    area.onChanged.addListener((changes) => this.onChanged(changes));
  }

  /** Resolves when every run so far is over. */
  public settled(): Promise<void> {
    return this._last;
  }

  private onChanged(changes: Record<string, unknown>): void {
    const keys = Object.keys(changes);
    const origins = keys.map((key) => SiteList.originOf(key)).filter((origin) => origin !== undefined);
    if (origins.length > 0) {
      this.schedule(origins);
    }
  }

  /** One run after the other, each with the newest list, so an older one never has the last word. */
  private schedule(changed: string[]): void {
    this._last = this._last.then(() => this.tryRun(changed));
  }

  private async tryRun(changed: string[]): Promise<void> {
    try {
      await this.run(changed);
    } catch (error) {
      console.error("Forgejo Ask couldn't apply the site list.", error);
    }
  }

  private async run(changed: string[]): Promise<void> {
    await this._values.read();
    const origins = this._sites.scriptOrigins;
    await this._scripts.apply(origins);
    const gone = changed.filter((origin) => !origins.includes(origin));
    await this._permissions.release(gone, origins);
  }
}
