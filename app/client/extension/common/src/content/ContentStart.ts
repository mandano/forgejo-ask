import type AppContext from "userscript/context/AppContext";
import type SiteList from "../sites/SiteList";

/**
 * Decides what the content script does on this page. The browser also runs it on other ports of an
 * added site's host (`SitePatterns`), where it does nothing.
 */
export default class ContentStart {
  public constructor(
    private readonly _origin: string,
    private readonly _sites: SiteList,
    private readonly _context: AppContext,
  ) {}

  public run(): void {
    if (this._sites.isAdded(this._origin)) {
      this._context.start();
      return;
    }

    // The visit after the site was removed. The background then takes the script and the permission away.
    if (this._sites.isLeaving(this._origin)) {
      const purge = this._context.settingsUi.sitePurge;
      purge.clear();
      this._sites.forget(this._origin);
    }
  }
}
