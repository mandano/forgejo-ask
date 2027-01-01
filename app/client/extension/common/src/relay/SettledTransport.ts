import type StreamingTransportInterface from "userscript/backend/StreamingTransportInterface";
import type TransportListenerInterface from "userscript/backend/TransportListenerInterface";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import type ExtensionValueStore from "../storage/ExtensionValueStore";

/**
 * Sends a request only once this page's settings have reached the storage. The background allows
 * the backend's address it reads there (`BackendUrlPolicy`), so the first request after the user
 * changed the address would otherwise be refused.
 */
export default class SettledTransport implements StreamingTransportInterface {
  public constructor(
    private readonly _values: ExtensionValueStore,
    private readonly _transport: StreamingTransportInterface,
  ) {}

  public async send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    await this._values.settled();
    await this._transport.send(request, listener, signal);
  }
}
