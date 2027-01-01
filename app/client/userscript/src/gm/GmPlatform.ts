import GmStreamTransport from "../backend/GmStreamTransport";
import GmTransport from "../backend/GmTransport";
import type StreamingTransportInterface from "../backend/StreamingTransportInterface";
import StreamTextReader from "../backend/StreamTextReader";
import type PlatformInterface from "../platform/PlatformInterface";
import GmValueStore from "../settings/GmValueStore";
import type TimerInterface from "../timing/TimerInterface";
import type GmApi from "./GmApi";
import GmMenu from "./GmMenu";

/**
 * The userscript manager's storage and menu, and the backend over `GM_xmlhttpRequest`. Never over
 * the page's `fetch`, on an http page either: the page's scripts can replace that function, and a
 * request to the backend carries the shared secret.
 */
export default class GmPlatform implements PlatformInterface {
  private static readonly TAMPERMONKEY = "Tampermonkey";
  public readonly product = "userscript";
  private _values: GmValueStore | undefined;
  private _backendTransport: StreamingTransportInterface | undefined;
  private _menu: GmMenu | undefined;

  public constructor(
    private readonly _gm: GmApi,
    private readonly _timer: TimerInterface,
  ) {}

  public get values(): GmValueStore {
    if (this._values === undefined) {
      this._values = new GmValueStore(this._gm.getValue, this._gm.setValue, this._gm.deleteValue);
    }

    return this._values;
  }

  /** The managers stream in different ways, and each way fails in the other manager. */
  public get backendTransport(): StreamingTransportInterface {
    if (this._backendTransport === undefined) {
      this._backendTransport = this._gm.scriptHandler === GmPlatform.TAMPERMONKEY ? this.streamTransport() : new GmTransport(this._gm.xmlhttpRequest);
    }

    return this._backendTransport;
  }

  public get menu(): GmMenu {
    if (this._menu === undefined) {
      this._menu = new GmMenu(this._gm.registerMenuCommand);
    }

    return this._menu;
  }

  private streamTransport(): GmStreamTransport {
    const reader = new StreamTextReader();
    return new GmStreamTransport(this._gm.xmlhttpRequest, reader, this._timer);
  }
}
