import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type BackendOutage from "../backend/BackendOutage";
import type CapabilitiesClientInterface from "../backend/CapabilitiesClientInterface";
import type CapabilitiesListenerInterface from "./CapabilitiesListenerInterface";

/**
 * What the backend offers for this page's repository, kept in memory only. A reply to an older
 * request that arrives after a newer one is dropped, so a refresh after saving the settings wins.
 */
export default class BackendCapabilities {
  private _current: CapabilitiesDto | undefined;
  private _outage: BackendOutage | undefined;
  private _requests = 0;
  private _listener: CapabilitiesListenerInterface | undefined;

  public constructor(
    private readonly _client: CapabilitiesClientInterface,
    private readonly _repo: string,
  ) {}

  /** `owner/name` of the repository asked about. */
  public get repo(): string {
    return this._repo;
  }

  /** Undefined until the backend answered, and while it gives no usable reply. */
  public get current(): CapabilitiesDto | undefined {
    return this._current;
  }

  /** Why the last reply is missing; undefined before the first one and while `current` is known. */
  public get outage(): BackendOutage | undefined {
    return this._outage;
  }

  public listen(listener: CapabilitiesListenerInterface): void {
    this._listener = listener;
  }

  public async refresh(): Promise<void> {
    this._requests += 1;
    const request = this._requests;
    const reply = await this._client.load(this._repo);
    if (request !== this._requests) {
      return;
    }

    if (typeof reply === "string") {
      this._current = undefined;
      this._outage = reply;
    } else {
      this._current = reply;
      this._outage = undefined;
    }
    this._listener?.onCapabilities();
  }
}
