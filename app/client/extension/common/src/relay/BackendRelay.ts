import type StreamingTransportInterface from "userscript/backend/StreamingTransportInterface";
import type PortApi from "../browser/PortApi";
import type RuntimeApi from "../browser/RuntimeApi";
import RelayExchange from "./RelayExchange";
import RelayPort from "./RelayPort";
import type RelayRequestGuard from "./RelayRequestGuard";

/**
 * Runs in the extension's background and sends the pages' requests to the local backend. There,
 * neither mixed content nor the browser's checks on requests to the local network stop them.
 */
export default class BackendRelay {
  public constructor(
    private readonly _runtime: RuntimeApi,
    private readonly _guard: RelayRequestGuard,
    private readonly _transport: StreamingTransportInterface,
  ) {}

  /** Call it while the background script loads: a stopped background is only woken for listeners added then. */
  public start(): void {
    this._runtime.onConnect.addListener((port) => this.accept(port));
  }

  private accept(port: PortApi): void {
    if (port.name !== RelayPort.NAME) {
      return;
    }

    if (port.sender?.id !== this._runtime.id) {
      port.disconnect();
      return;
    }

    const exchange = new RelayExchange(port, this._guard, this._transport);
    exchange.start();
  }
}
