import type SiteTrust from "../trust/SiteTrust";
import type StreamingTransportInterface from "./StreamingTransportInterface";
import type TransportListenerInterface from "./TransportListenerInterface";
import type TransportRequestDto from "./TransportRequestDto";

/**
 * Lets a request through only while the user trusts this page's site, asked anew for every request.
 * Every client of the backend sends through it, so no code path can skip the check.
 */
export default class TrustedSiteTransport implements StreamingTransportInterface {
  public constructor(
    private readonly _trust: SiteTrust,
    private readonly _transport: StreamingTransportInterface,
  ) {}

  public async send(request: TransportRequestDto, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    if (this._trust.state !== "trusted") {
      throw new Error("this site isn't trusted");
    }

    await this._transport.send(request, listener, signal);
  }
}
