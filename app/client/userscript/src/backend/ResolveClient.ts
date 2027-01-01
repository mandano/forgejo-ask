import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type SettingsStoreInterface from "../settings/SettingsStoreInterface";
import type ResolveClientInterface from "./ResolveClientInterface";
import StatusListener from "./StatusListener";
import type StreamingTransportInterface from "./StreamingTransportInterface";
import type TransportRequestDto from "./TransportRequestDto";

/** Sends `DELETE /v1/sessions/{id}` so the backend deletes an agent session, its transcript and unused checkout. */
export default class ResolveClient implements ResolveClientInterface {
  public constructor(
    private readonly _settings: SettingsStoreInterface,
    private readonly _transport: StreamingTransportInterface,
  ) {}

  public async resolve(sessionId: string): Promise<boolean> {
    const settings = this._settings.load();
    if (settings.secret === "") {
      return false;
    }

    const path = AskProtocol.SESSION_PATH.fill({ sessionId });
    const request: TransportRequestDto = {
      method: "DELETE",
      url: `${settings.backendUrl}${path}`,
      headers: { [AskProtocol.SECRET_HEADER]: settings.secret },
    };
    const listener = new StatusListener();
    const controller = new AbortController();

    const reached = await this.trySend(request, listener, controller.signal);
    return reached && listener.succeeded;
  }

  private async trySend(request: TransportRequestDto, listener: StatusListener, signal: AbortSignal): Promise<boolean> {
    try {
      await this._transport.send(request, listener, signal);
      return true;
    } catch {
      return false;
    }
  }
}
