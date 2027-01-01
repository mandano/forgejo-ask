import type PermissionsApi from "../browser/PermissionsApi";
import type SitePatterns from "./SitePatterns";

/** The browser's permissions for the sites: asked for when one is added, given back once it is gone. */
export default class SitePermissions {
  /** The backend's hosts, as in the manifest. Firefox lets the user take them away, so they are asked for again. */
  public static readonly BACKEND: readonly string[] = ["http://127.0.0.1/*", "http://localhost/*"];

  public constructor(
    private readonly _permissions: PermissionsApi,
    private readonly _patterns: SitePatterns,
  ) {}

  /** Call it directly in the user's click: the browser refuses to ask after anything was awaited. */
  public async request(origin: string): Promise<boolean> {
    const site = this._patterns.permission(origin);
    return this.tryRequest([site, ...SitePermissions.BACKEND]);
  }

  /**
   * Gives back the permissions of `gone`, except a host that one of `remaining` needs too. It never looks
   * for other unused permissions: one may belong to a site the user is adding right now.
   */
  public async release(gone: string[], remaining: string[]): Promise<void> {
    const needed = remaining.map((origin) => this._patterns.permission(origin));
    const kept = [...needed, ...SitePermissions.BACKEND];
    const patterns = gone.map((origin) => this._patterns.permission(origin));
    const unused = patterns.filter((pattern) => !kept.includes(pattern));
    if (unused.length > 0) {
      await this._permissions.remove({ origins: unused });
    }
  }

  private async tryRequest(origins: string[]): Promise<boolean> {
    try {
      return await this._permissions.request({ origins });
    } catch {
      return false;
    }
  }
}
