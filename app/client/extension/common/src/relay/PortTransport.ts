import type StreamingTransportInterface from "userscript/backend/StreamingTransportInterface";
import type TransportListenerInterface from "userscript/backend/TransportListenerInterface";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import type RuntimeApi from "../browser/RuntimeApi";
import PortExchange from "./PortExchange";
import type RelayMessageGuard from "./RelayMessageGuard";
import RelayPort from "./RelayPort";

/** Sends a page's requests through the extension's background (`BackendRelay`), on http and https pages alike. */
export default class PortTransport implements StreamingTransportInterface {
  public constructor(
    private readonly _runtime: RuntimeApi,
    private readonly _guard: RelayMessageGuard,
  ) {}

  public async send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    signal.throwIfAborted();
    const port = this._runtime.connect({ name: RelayPort.NAME });
    await new Promise<void>((resolve, reject) => {
      const exchange = new PortExchange(port, this._guard, listener, resolve, reject);
      exchange.start(request, signal);
    });
  }
}
