import type BackendAddressInterface from "./BackendAddressInterface";
import type LoopbackUrlPolicy from "./LoopbackUrlPolicy";

/**
 * Which URLs the background may fetch: the API of the backend in the settings, and nothing else on
 * this machine. So the relay can't be led to another local service, such as a development server
 * or a router's page behind `localhost`.
 */
export default class BackendUrlPolicy {
  private static readonly API_PATH = "/v1/";

  public constructor(
    private readonly _loopback: LoopbackUrlPolicy,
    private readonly _address: BackendAddressInterface,
  ) {}

  public async isAllowed(url: string): Promise<boolean> {
    if (!this._loopback.isAllowed(url)) {
      return false;
    }

    const address = await this._address.load();
    if (address === undefined || !URL.canParse(address)) {
      return false;
    }

    // The parser resolves `..`, so a path can't climb out of the API's.
    const target = new URL(url);
    const backend = new URL(address);
    const folder = backend.pathname.replace(/\/+$/, "");
    const hasCredentials = target.username !== "" || target.password !== "";
    return !hasCredentials && target.origin === backend.origin && target.pathname.startsWith(`${folder}${BackendUrlPolicy.API_PATH}`);
  }
}
