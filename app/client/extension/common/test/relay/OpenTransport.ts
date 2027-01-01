import type StreamingTransportInterface from "userscript/backend/StreamingTransportInterface";
import type TransportListenerInterface from "userscript/backend/TransportListenerInterface";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";

/** A response that stays open until it is aborted. The test sends its pieces through `listener`. */
export default class OpenTransport implements StreamingTransportInterface {
  public listener: TransportListenerInterface | undefined;
  public signal: AbortSignal | undefined;

  public send(_request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    this.listener = listener;
    this.signal = signal;
    return new Promise(function (_resolve, reject) {
      signal.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
    });
  }
}
