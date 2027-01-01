import type GmXhrApi from "../gm/GmXhrApi";
import type { GmXhrResponse } from "../gm/GmXhrApi";
import GmXhrExchange from "./GmXhrExchange";
import type StreamingTransportInterface from "./StreamingTransportInterface";
import type TransportListenerInterface from "./TransportListenerInterface";
import type TransportRequestDto from "./TransportRequestDto";

/**
 * Sends through `GM_xmlhttpRequest`, for a Forgejo served over https, where `fetch` to the
 * http backend would be blocked as mixed content. Text arrives with each progress event;
 * a manager that fills `responseText` only at the end shows the answer at once. Tampermonkey is
 * one, so it gets `GmStreamTransport` instead.
 */
export default class GmTransport implements StreamingTransportInterface {
  public constructor(private readonly _xhr: GmXhrApi) {}

  public send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => this.start(request, listener, signal, resolve, reject));
  }

  private start(
    request: TransportRequestDto,
    listener: TransportListenerInterface,
    signal: AbortSignal,
    resolve: () => void,
    reject: (error: Error) => void,
  ): void {
    const exchange = new GmXhrExchange(listener);
    const update = (response: GmXhrResponse): void => exchange.update(response);
    const fail = (): void => reject(new Error("GM_xmlhttpRequest failed"));

    const control = this._xhr({
      method: request.method,
      url: request.url,
      headers: request.headers,
      data: request.body,
      onreadystatechange: update,
      onprogress: update,
      onload: (response) => this.finish(exchange, response, resolve),
      onerror: fail,
      ontimeout: fail,
      onabort: () => reject(new Error("aborted")),
    });

    signal.addEventListener("abort", () => control.abort(), { once: true });
  }

  private finish(exchange: GmXhrExchange, response: GmXhrResponse, resolve: () => void): void {
    exchange.update(response);
    resolve();
  }
}
