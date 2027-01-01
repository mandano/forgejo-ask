import type StreamingTransportInterface from "../../src/backend/StreamingTransportInterface";
import type TransportListenerInterface from "../../src/backend/TransportListenerInterface";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";

/** Replays a fixed status and body chunks, or rejects when `status` is undefined. */
export default class StreamingTransport implements StreamingTransportInterface {
  public readonly requests: TransportRequestDto[] = [];
  public readonly signals: AbortSignal[] = [];

  public constructor(
    private readonly _status: number | undefined,
    private readonly _chunks: string[] = [],
  ) {}

  public async send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    this.requests.push(request);
    this.signals.push(signal);
    if (this._status === undefined) {
      throw new TypeError("Failed to fetch");
    }

    listener.onStatus(this._status);
    for (const chunk of this._chunks) {
      listener.onText(chunk);
    }
  }
}
