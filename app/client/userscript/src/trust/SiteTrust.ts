import type OriginList from "./OriginList";
import type SiteTrustState from "./SiteTrustState";

/**
 * Whether the user trusted this page's site, and the lists of every site. The backend can't tell
 * sites apart on https pages, so this check is what keeps a page from being sent anywhere.
 */
export default class SiteTrust {
  public static readonly TRUSTED_KEY = "trustedOrigins";
  public static readonly OFF_KEY = "offOrigins";
  public static readonly PURGE_KEY = "originsToPurge";

  public constructor(
    private readonly _origin: string,
    private readonly _trusted: OriginList,
    private readonly _off: OriginList,
    private readonly _purges: OriginList,
  ) {}

  /** This page's site. */
  public get origin(): string {
    return this._origin;
  }

  public get state(): SiteTrustState {
    if (this._off.has(this._origin)) {
      return "off";
    }

    return this._trusted.has(this._origin) ? "trusted" : "untrusted";
  }

  public get trustedOrigins(): string[] {
    return this._trusted.all();
  }

  public get offOrigins(): string[] {
    return this._off.all();
  }

  /** Whether this site's threads must be deleted: its trust was removed, maybe from another site. */
  public get needsPurge(): boolean {
    return this._purges.has(this._origin);
  }

  public trust(): void {
    this._off.remove(this._origin);
    this._trusted.add(this._origin);
  }

  /** The site's threads are in its own `localStorage`, so they are deleted on the next visit there. */
  public untrust(origin: string): void {
    this._purges.add(origin);
    this._trusted.remove(origin);
  }

  /** Hides the script on this site, and removes its trust and its threads. */
  public switchOff(): void {
    this.untrust(this._origin);
    this._off.add(this._origin);
  }

  /** The site is untrusted afterwards, so the user is asked again there. */
  public switchOn(origin: string): void {
    this._off.remove(origin);
  }

  public purged(): void {
    this._purges.remove(this._origin);
  }
}
