import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type SettingsStoreInterface from "../settings/SettingsStoreInterface";
import type BackendOutage from "./BackendOutage";
import BodyListener from "./BodyListener";
import type CapabilitiesClientInterface from "./CapabilitiesClientInterface";
import type CapabilitiesGuard from "./CapabilitiesGuard";
import type StreamingTransportInterface from "./StreamingTransportInterface";
import type TransportRequestDto from "./TransportRequestDto";

/** Sends `GET /v1/repos/{owner}/{name}/capabilities` for an `owner/name` and checks the reply. */
export default class CapabilitiesClient implements CapabilitiesClientInterface {
  public constructor(
    private readonly _settings: SettingsStoreInterface,
    private readonly _transport: StreamingTransportInterface,
    private readonly _guard: CapabilitiesGuard,
    /** The origin of the page, which says what Forgejo the repository is on. */
    private readonly _origin: string,
  ) {}

  public async load(repo: string): Promise<CapabilitiesDto | BackendOutage> {
    const settings = this._settings.load();
    if (settings.secret === "") {
      return "secret-missing";
    }

    const slash = repo.indexOf("/");
    const owner = repo.slice(0, slash);
    const name = repo.slice(slash + 1);
    const path = AskProtocol.CAPABILITIES_PATH.fill({ owner, name });
    const query = new URLSearchParams({ [AskProtocol.ORIGIN_PARAM]: this._origin });
    const request: TransportRequestDto = {
      method: "GET",
      url: `${settings.backendUrl}${path}?${query}`,
      headers: { [AskProtocol.SECRET_HEADER]: settings.secret },
    };
    const listener = new BodyListener();
    const controller = new AbortController();

    const reached = await this.tryGet(request, listener, controller.signal);
    if (!reached) {
      return "unreachable";
    }

    const outage = listener.outage;
    if (outage !== undefined) {
      return outage;
    }

    const json = this.tryParse(listener.body);
    const capabilities = this._guard.check(json);
    return capabilities ?? "error";
  }

  private async tryGet(request: TransportRequestDto, listener: BodyListener, signal: AbortSignal): Promise<boolean> {
    try {
      await this._transport.send(request, listener, signal);
      return true;
    } catch {
      return false;
    }
  }

  private tryParse(body: string): unknown {
    try {
      return JSON.parse(body);
    } catch {
      return undefined;
    }
  }
}
