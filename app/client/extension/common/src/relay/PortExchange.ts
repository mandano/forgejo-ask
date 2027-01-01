import type TransportListenerInterface from "userscript/backend/TransportListenerInterface";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import type PortApi from "../browser/PortApi";
import type RelayMessageGuard from "./RelayMessageGuard";

/**
 * The page's side of one request: hands the background's messages to the listener until the response ends.
 *
 * It confirms every piece of the response. Firefox stops an extension's background after 30 seconds without an
 * incoming event, even while it passes on a response. The backend sends something at least every 15 seconds
 * (`SseKeepAlive`), so the confirmations keep the background running, without a timer that a hidden tab slows down.
 */
export default class PortExchange {
  /** The background ignores it (`RelayExchange`): only its arrival counts. */
  public static readonly RECEIVED = { type: "received" };

  private _open = true;

  public constructor(
    private readonly _port: PortApi,
    private readonly _guard: RelayMessageGuard,
    private readonly _listener: TransportListenerInterface,
    private readonly _resolve: () => void,
    private readonly _reject: (error: Error) => void,
  ) {}

  public start(request: TransportRequestDto, signal: AbortSignal): void {
    this._port.onMessage.addListener((message) => this.onMessage(message));
    this._port.onDisconnect.addListener(() => this.fail("the extension's background closed the connection"));
    signal.addEventListener("abort", () => this.fail("aborted"), { once: true });
    this._port.postMessage(request);
  }

  private onMessage(value: unknown): void {
    const message = this._guard.check(value);
    if (message === undefined || !this._open) {
      return;
    }

    switch (message.type) {
      case "status":
        this._listener.onStatus(message.status);
        this.confirm();
        break;
      case "text":
        this._listener.onText(message.text);
        this.confirm();
        break;
      case "end":
        this.close();
        this._resolve();
        break;
      case "error":
        this.fail("the extension's background couldn't complete the request");
        break;
    }
  }

  /** The listener may have aborted the request, which closes the port. */
  private confirm(): void {
    if (this._open) {
      this._port.postMessage(PortExchange.RECEIVED);
    }
  }

  private fail(reason: string): void {
    if (!this._open) {
      return;
    }

    this.close();
    const error = new Error(reason);
    this._reject(error);
  }

  private close(): void {
    this._open = false;
    this._port.disconnect();
  }
}
