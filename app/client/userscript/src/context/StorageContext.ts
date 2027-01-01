import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import SettingsStore from "../settings/SettingsStore";
import type ValueStoreInterface from "../settings/ValueStoreInterface";
import BrowserStorage from "../storage/BrowserStorage";
import LineContentGuard from "../threads/LineContentGuard";
import ThreadGuard from "../threads/ThreadGuard";
import ThreadModeRule from "../threads/ThreadModeRule";
import ThreadStore from "../threads/ThreadStore";
import OriginList from "../trust/OriginList";
import OriginListGuard from "../trust/OriginListGuard";
import SiteTrust from "../trust/SiteTrust";
import type AppRuntime from "./AppRuntime";

/**
 * Everything the userscript keeps in the browser: the settings in the platform's private storage,
 * out of the page's reach, and the threads in `localStorage`.
 */
export default class StorageContext {
  private _modeGuard: AskModeGuard | undefined;
  private _settings: SettingsStore | undefined;
  private _siteTrust: SiteTrust | undefined;
  private _browser: BrowserStorage | undefined;
  private _threads: ThreadStore | undefined;

  public constructor(private readonly _runtime: AppRuntime) {}

  public get modeGuard(): AskModeGuard {
    if (this._modeGuard === undefined) {
      this._modeGuard = new AskModeGuard();
    }

    return this._modeGuard;
  }

  public get values(): ValueStoreInterface {
    return this._runtime.platform.values;
  }

  public get settings(): SettingsStore {
    if (this._settings === undefined) {
      this._settings = new SettingsStore(this.values, this.modeGuard);
    }

    return this._settings;
  }

  /** The sites the user trusts or switched off, read from the private storage at each call. */
  public get siteTrust(): SiteTrust {
    if (this._siteTrust === undefined) {
      const guard = new OriginListGuard();
      const trusted = new OriginList(this.values, SiteTrust.TRUSTED_KEY, guard);
      const off = new OriginList(this.values, SiteTrust.OFF_KEY, guard);
      const purges = new OriginList(this.values, SiteTrust.PURGE_KEY, guard);
      this._siteTrust = new SiteTrust(this._runtime.origin, trusted, off, purges);
    }

    return this._siteTrust;
  }

  public get browser(): BrowserStorage {
    if (this._browser === undefined) {
      this._browser = new BrowserStorage(this._runtime.localStorage);
    }

    return this._browser;
  }

  /** Every page's threads; the page's repository and the open threads list share it. */
  public get threads(): ThreadStore {
    if (this._threads === undefined) {
      const modeRule = new ThreadModeRule();
      const lineContents = new LineContentGuard();
      const toolCalls = new ToolCallGuard();
      const guard = new ThreadGuard(this.modeGuard, modeRule, lineContents, toolCalls);
      this._threads = new ThreadStore(this.browser, guard);
    }

    return this._threads;
  }
}
