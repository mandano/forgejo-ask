import type { GmXhrResponse } from "../gm/GmXhrApi";
import type TimerInterface from "../timing/TimerInterface";
import type GmXhrExchange from "./GmXhrExchange";
import type StreamTextReader from "./StreamTextReader";
import type TransportListenerInterface from "./TransportListenerInterface";

/**
 * The state of one `GM_xmlhttpRequest` with `responseType: "stream"`: reports the status, then reads
 * the response's stream once. Without a stream, the text of `responseText` is forwarded instead.
 */
export default class GmStreamExchange {
  private _reading: Promise<void> | undefined;

  public constructor(
    private readonly _text: GmXhrExchange,
    private readonly _reader: StreamTextReader,
    private readonly _listener: TransportListenerInterface,
    private readonly _signal: AbortSignal,
    private readonly _timer: TimerInterface,
    private readonly _fail: (error: Error) => void,
  ) {}

  public update(response: GmXhrResponse): void {
    if (this._reading !== undefined) {
      return;
    }

    // Reports the status, which must come before any text of the stream.
    this._text.update(response);
    const hasStatus = response.readyState >= 2 && response.status > 0;
    if (hasStatus && this.isStream(response.response)) {
      this._reading = this._reader.run(response.response, this._listener, this._signal);
      this._reading.catch(this._fail);
    }
  }

  /**
   * For the request's `onload`. Resolves once the pieces that arrived are read. In Chromium, Tampermonkey
   * doesn't close the stream of a body, so its end can't be waited for: after `onload` nothing more
   * arrives, and reading what is queued takes no longer than until the next timer.
   */
  public async finish(response: GmXhrResponse): Promise<void> {
    this.update(response);
    if (this._reading === undefined) {
      return;
    }

    const queueRead = this._timer.wait(0);
    await Promise.race([this._reading, queueRead]);
  }

  // Not `instanceof`: the manager may create the stream in another JavaScript realm.
  private isStream(value: unknown): value is ReadableStream<Uint8Array> {
    return typeof value === "object" && value !== null && "getReader" in value && typeof value.getReader === "function";
  }
}
