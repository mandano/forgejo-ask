import type TransportListenerInterface from "./TransportListenerInterface";
import type TransportRequestDto from "./TransportRequestDto";

/** Sends a request and hands the response body over in pieces. Rejects only when no response arrives. */
export default interface StreamingTransportInterface {
  send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void>;
}
