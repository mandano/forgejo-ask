import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type SettingsStoreInterface from "../settings/SettingsStoreInterface";
import type BackendOutage from "./BackendOutage";
import BodyListener from "./BodyListener";
import type CacheClearResultGuard from "./CacheClearResultGuard";
import type RepoCacheClientInterface from "./RepoCacheClientInterface";
import type StreamingTransportInterface from "./StreamingTransportInterface";
import type TransportRequestDto from "./TransportRequestDto";

/** Sends `DELETE /v1/repos/{owner}/{name}/cache` for an `owner/name` and checks the reply. */
export default class RepoCacheClient implements RepoCacheClientInterface {
  public constructor(
    private readonly _settings: SettingsStoreInterface,
    private readonly _transport: StreamingTransportInterface,
    private readonly _guard: CacheClearResultGuard,
    /** The origin of the page, which says what Forgejo the repository is on. */
    private readonly _origin: string,
  ) {}

  public async clear(repo: string): Promise<CacheClearResultDto | BackendOutage> {
    const settings = this._settings.load();
    if (settings.secret === "") {
      return "secret-missing";
    }

    const slash = repo.indexOf("/");
    const owner = repo.slice(0, slash);
    const name = repo.slice(slash + 1);
    const path = AskProtocol.REPO_CACHE_PATH.fill({ owner, name });
    const query = new URLSearchParams({ [AskProtocol.ORIGIN_PARAM]: this._origin });
    const request: TransportRequestDto = {
      method: "DELETE",
      url: `${settings.backendUrl}${path}?${query}`,
      headers: { [AskProtocol.SECRET_HEADER]: settings.secret },
    };
    const listener = new BodyListener();
    const controller = new AbortController();

    const reached = await this.trySend(request, listener, controller.signal);
    if (!reached) {
      return "unreachable";
    }

    const outage = listener.outage;
    if (outage !== undefined) {
      return outage;
    }

    const json = this.tryParse(listener.body);
    const result = this._guard.check(json);
    return result ?? "error";
  }

  private async trySend(request: TransportRequestDto, listener: BodyListener, signal: AbortSignal): Promise<boolean> {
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
