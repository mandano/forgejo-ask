import type StreamingTransportInterface from "./StreamingTransportInterface";
import type StreamTextReader from "./StreamTextReader";
import type TransportListenerInterface from "./TransportListenerInterface";
import type TransportRequestDto from "./TransportRequestDto";

/**
 * Streams with `fetch`. Works when Forgejo is served over http (no mixed content); the backend
 * allows the Forgejo origin through CORS.
 */
export default class FetchTransport implements StreamingTransportInterface {
  public constructor(
    private readonly _fetch: typeof fetch,
    private readonly _reader: StreamTextReader,
  ) {}

  public async send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    const response = await this._fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal,
    });
    listener.onStatus(response.status);

    if (response.body === null) {
      return;
    }

    await this._reader.run(response.body, listener, signal);
  }
}
