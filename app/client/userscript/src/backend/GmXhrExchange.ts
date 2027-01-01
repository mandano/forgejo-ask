import type { GmXhrResponse } from "../gm/GmXhrApi";
import type TransportListenerInterface from "./TransportListenerInterface";

/**
 * The state of one `GM_xmlhttpRequest`: reports the status once and forwards only the
 * part of `responseText` that is new since the last callback.
 */
export default class GmXhrExchange {
  private _statusSent = false;
  private _seen = 0;

  public constructor(private readonly _listener: TransportListenerInterface) {}

  public update(response: GmXhrResponse): void {
    if (!this._statusSent && response.readyState >= 2 && response.status > 0) {
      this._statusSent = true;
      this._listener.onStatus(response.status);
    }

    const text = response.responseText ?? "";
    if (this._statusSent && text.length > this._seen) {
      const fresh = text.slice(this._seen);
      this._seen = text.length;
      this._listener.onText(fresh);
    }
  }
}
