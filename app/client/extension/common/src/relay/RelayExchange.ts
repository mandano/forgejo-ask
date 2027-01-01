import type StreamingTransportInterface from "userscript/backend/StreamingTransportInterface";
import type TransportListenerInterface from "userscript/backend/TransportListenerInterface";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import type PortApi from "../browser/PortApi";
import type RelayMessageDto from "./RelayMessageDto";
import type RelayRequestGuard from "./RelayRequestGuard";

/** The background's side of one request: sends it to the backend and passes the response on as it arrives. */
export default class RelayExchange implements TransportListenerInterface {
  /** Aborted when the page closes the port, which ends the request to the backend too. */
  private readonly _closed = new AbortController();
  private _started = false;

  public constructor(
    private readonly _port: PortApi,
    private readonly _guard: RelayRequestGuard,
    private readonly _transport: StreamingTransportInterface,
  ) {}

  public start(): void {
    this._port.onDisconnect.addListener(() => this._closed.abort());
    this._port.onMessage.addListener((message) => void this.onMessage(message));
  }

  public onStatus(status: number): void {
    this.post({ type: "status", status });
  }

  public onText(text: string): void {
    this.post({ type: "text", text });
  }

  /** Only the first message is a request. The later ones confirm a piece of the response (`PortExchange`). */
  private async onMessage(message: unknown): Promise<void> {
    if (this._started) {
      return;
    }

    this._started = true;
    const request = await this._guard.check(message);
    if (request === undefined) {
      this.post({ type: "error" });
      return;
    }

    const last = await this.trySend(request);
    this.post(last);
  }

  private async trySend(request: TransportRequestDto): Promise<RelayMessageDto> {
    try {
      await this._transport.send(request, this, this._closed.signal);
      return { type: "end" };
    } catch {
      return { type: "error" };
    }
  }

  private post(message: RelayMessageDto): void {
    if (!this._closed.signal.aborted) {
      this._port.postMessage(message);
    }
  }
}
