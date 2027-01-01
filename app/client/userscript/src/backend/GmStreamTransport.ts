import type GmXhrApi from "../gm/GmXhrApi";
import type { GmXhrResponse } from "../gm/GmXhrApi";
import type TimerInterface from "../timing/TimerInterface";
import GmStreamExchange from "./GmStreamExchange";
import GmXhrExchange from "./GmXhrExchange";
import type StreamingTransportInterface from "./StreamingTransportInterface";
import type StreamTextReader from "./StreamTextReader";
import type TransportListenerInterface from "./TransportListenerInterface";
import type TransportRequestDto from "./TransportRequestDto";

/**
 * `GmTransport` for Tampermonkey, which fills `responseText` only at the end but hands out the body as a
 * stream for `responseType: "stream"`. Not for Violentmonkey: with any `responseType`, its
 * `responseText` is empty at the end, and it has no stream.
 */
export default class GmStreamTransport implements StreamingTransportInterface {
  public constructor(
    private readonly _xhr: GmXhrApi,
    private readonly _reader: StreamTextReader,
    private readonly _timer: TimerInterface,
  ) {}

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
    const text = new GmXhrExchange(listener);
    const exchange = new GmStreamExchange(text, this._reader, listener, signal, this._timer, reject);
    const update = (response: GmXhrResponse): void => exchange.update(response);
    const fail = (): void => reject(new Error("GM_xmlhttpRequest failed"));

    const control = this._xhr({
      method: request.method,
      url: request.url,
      headers: request.headers,
      data: request.body,
      responseType: "stream",
      onreadystatechange: update,
      onprogress: update,
      onload: (response) => exchange.finish(response).then(resolve, reject),
      onerror: fail,
      ontimeout: fail,
      onabort: () => reject(new Error("aborted")),
    });

    signal.addEventListener("abort", () => control.abort(), { once: true });
  }
}
