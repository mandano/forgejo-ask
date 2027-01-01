import type OpenThreadsList from "../threads/OpenThreadsList";
import type SiteTrust from "./SiteTrust";

/**
 * Deletes a site's threads on the first visit after its trust was removed. Nothing may be sent from
 * there any more, so the ids of their backend sessions wait in the resolve queue: they are deleted
 * once the site is trusted again, or by the backend's own expiry.
 */
export default class SitePurge {
  public constructor(
    private readonly _trust: SiteTrust,
    private readonly _threads: OpenThreadsList,
  ) {}

  public run(): void {
    if (this._trust.needsPurge) {
      this.clear();
    }
  }

  /** Deletes the threads whether or not a purge was noted. The extension calls it on a site that was removed. */
  public clear(): void {
    this._threads.clearAll();
    this._trust.purged();
  }
}
