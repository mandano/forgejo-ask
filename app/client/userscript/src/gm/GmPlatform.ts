import FetchTransport from "../backend/FetchTransport";
import GmStreamTransport from "../backend/GmStreamTransport";
import GmTransport from "../backend/GmTransport";
import type StreamingTransportInterface from "../backend/StreamingTransportInterface";
import StreamTextReader from "../backend/StreamTextReader";
import TransportSelector from "../backend/TransportSelector";
import type PlatformInterface from "../platform/PlatformInterface";
import GmValueStore from "../settings/GmValueStore";
import type TimerInterface from "../timing/TimerInterface";
import type GmApi from "./GmApi";
import GmMenu from "./GmMenu";

/**
 * The userscript manager's storage and menu, and the backend over `fetch` or `GM_xmlhttpRequest`
 * depending on the page's protocol.
 */
export default class GmPlatform implements PlatformInterface {
  private static readonly TAMPERMONKEY = "Tampermonkey";
  public readonly product = "userscript";
  private _values: GmValueStore | undefined;
  private _backendTransport: TransportSelector | undefined;
  private _menu: GmMenu | undefined;

  /** `_fetch` must be bound to `window`: an unbound one throws "Illegal invocation" in Chromium. */
  public constructor(
    private readonly _gm: GmApi,
    private readonly _pageProtocol: string,
    private readonly _fetch: typeof globalThis.fetch,
    private readonly _timer: TimerInterface,
  ) {}

  public get values(): GmValueStore {
    if (this._values === undefined) {
      this._values = new GmValueStore(this._gm.getValue, this._gm.setValue, this._gm.deleteValue);
    }

    return this._values;
  }

  public get backendTransport(): TransportSelector {
    if (this._backendTransport === undefined) {
      const reader = new StreamTextReader();
      const fetchTransport = new FetchTransport(this._fetch, reader);
      const gmTransport = this.gmTransport(reader);
      this._backendTransport = new TransportSelector(this._pageProtocol, fetchTransport, gmTransport);
    }

    return this._backendTransport;
  }

  public get menu(): GmMenu {
    if (this._menu === undefined) {
      this._menu = new GmMenu(this._gm.registerMenuCommand);
    }

    return this._menu;
  }

  /** The managers stream in different ways, and each way fails in the other manager. */
  private gmTransport(reader: StreamTextReader): StreamingTransportInterface {
    if (this._gm.scriptHandler === GmPlatform.TAMPERMONKEY) {
      return new GmStreamTransport(this._gm.xmlhttpRequest, reader, this._timer);
    }

    return new GmTransport(this._gm.xmlhttpRequest);
  }
}
