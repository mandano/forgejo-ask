import type StreamingTransportInterface from "./StreamingTransportInterface";
import type TransportListenerInterface from "./TransportListenerInterface";
import type TransportRequestDto from "./TransportRequestDto";

/**
 * Uses `fetch` (real streaming) unless the page is https and the backend http: the browser
 * would block that as mixed content, so `GM_xmlhttpRequest` takes over.
 */
export default class TransportSelector implements StreamingTransportInterface {
  public constructor(
    private readonly _pageProtocol: string,
    private readonly _fetch: StreamingTransportInterface,
    private readonly _gm: StreamingTransportInterface,
  ) {}

  public send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    const mixedContent = this._pageProtocol === "https:" && request.url.startsWith("http:");
    const transport = mixedContent ? this._gm : this._fetch;
    return transport.send(request, listener, signal);
  }
}
