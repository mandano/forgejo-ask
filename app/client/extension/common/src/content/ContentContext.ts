import type AppRuntime from "userscript/context/AppRuntime";
import AppContextLoader from "userscript/context/AppContextLoader";
import type ContentApi from "../browser/ContentApi";
import ExtensionMenu from "../platform/ExtensionMenu";
import ExtensionPlatform from "../platform/ExtensionPlatform";
import PortTransport from "../relay/PortTransport";
import RelayMessageGuard from "../relay/RelayMessageGuard";
import SettledTransport from "../relay/SettledTransport";
import type SiteList from "../sites/SiteList";
import SiteListFactory from "../sites/SiteListFactory";
import ExtensionValueStore from "../storage/ExtensionValueStore";
import ContentStart from "./ContentStart";
import SettledReload from "./SettledReload";
import SiteStorage from "./SiteStorage";

/**
 * The content script's object graph: the userscript's features on the extension's platform. No getter
 * touches the page, the storage or the network; `start()` does.
 */
export default class ContentContext {
  private _values: ExtensionValueStore | undefined;
  private _sites: SiteList | undefined;
  private _runtime: AppRuntime | undefined;

  public constructor(
    private readonly _window: Window & typeof globalThis,
    private readonly _chrome: ContentApi,
  ) {}

  public get values(): ExtensionValueStore {
    if (this._values === undefined) {
      this._values = new ExtensionValueStore(this._chrome.storage.local);
    }

    return this._values;
  }

  public get sites(): SiteList {
    if (this._sites === undefined) {
      const siteLists = new SiteListFactory();
      this._sites = siteLists.create(this.values);
    }

    return this._sites;
  }

  /** What the userscript's code takes from the page and from the extension. */
  public get runtime(): AppRuntime {
    if (this._runtime === undefined) {
      const window = this._window;
      const { origin, pathname } = window.location;
      const reload = new SettledReload(this.values, () => window.location.reload());
      this._runtime = {
        window,
        document: window.document,
        pathname,
        origin,
        reload: () => void reload.run(),
        localStorage: new SiteStorage(window.localStorage, this.sites, origin),
        fetch: window.fetch.bind(window),
        setTimeout: window.setTimeout.bind(window),
        MutationObserver: window.MutationObserver,
        ResizeObserver: window.ResizeObserver,
        DOMParser: window.DOMParser,
        platform: this.platform(),
      };
    }

    return this._runtime;
  }

  /** Loads the settings first, so the rest of the code can read them synchronously. */
  public async start(): Promise<void> {
    await this.values.load();
    const loader = new AppContextLoader(this.runtime);
    const context = loader.load();
    const start = new ContentStart(this.runtime.origin, this.sites, context);
    start.run();
  }

  /** Used once, for the runtime, so it isn't kept. */
  private platform(): ExtensionPlatform {
    const messages = new RelayMessageGuard();
    const relay = new PortTransport(this._chrome.runtime, messages);
    const transport = new SettledTransport(this.values, relay);
    const menu = new ExtensionMenu(this._chrome.runtime);
    return new ExtensionPlatform(this.values, transport, menu);
  }
}
