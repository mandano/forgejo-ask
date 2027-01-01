import SiteGate from "../trust/SiteGate";
import AskButtons from "../ui/AskButtons";
import ButtonLocker from "../ui/ButtonLocker";
import ClosedShadowHost from "../ui/ClosedShadowHost";
import DiffObserver from "../ui/DiffObserver";
import LockedBadge from "../ui/LockedBadge";
import LockedButtons from "../ui/LockedButtons";
import LockedPage from "../ui/LockedPage";
import NoThreadPresence from "../ui/NoThreadPresence";
import PageAskButton from "../ui/PageAskButton";
import PageProfiles from "../ui/PageProfiles";
import TrustDialog from "../ui/TrustDialog";
import TrustDialogBuilder from "../ui/TrustDialogBuilder";
import type PageContext from "./PageContext";

/**
 * The page while its site isn't trusted. It has its own buttons and badge, so nothing of the usual
 * page (threads, panel, backend) is built before the user trusts the site.
 */
export default class LockedPageContext {
  private _dialog: TrustDialog | undefined;
  private _gate: SiteGate | undefined;

  public constructor(private readonly _page: PageContext) {}

  public get dialog(): TrustDialog {
    if (this._dialog === undefined) {
      const document = this._page.app.runtime.document;
      const host = new ClosedShadowHost(document, TrustDialog.HOST_CLASS);
      const builder = new TrustDialogBuilder(document);
      this._dialog = new TrustDialog(document, host, builder, this._page.app.runtime.origin);
    }

    return this._dialog;
  }

  /** The grey buttons, the badge and the dialog all report to it. */
  public get gate(): SiteGate {
    if (this._gate === undefined) {
      const runtime = this._page.app.runtime;
      const title = this.title();
      const badge = new LockedBadge(runtime.document, title);
      const locker = new ButtonLocker(runtime.document, title);
      const buttons = this.buttons();
      const pageButton = this.pageButton();
      const locked = new LockedButtons(buttons, locker);
      const observer = new DiffObserver(runtime.MutationObserver, locked);
      const page = new LockedPage(observer, pageButton, locker, badge);
      const gate = new SiteGate(this._page.app.storage.siteTrust, page, this.dialog);
      buttons.listen(gate);
      pageButton?.listen(gate);
      badge.listen(gate);
      this.dialog.listen(gate);
      this._gate = gate;
    }

    return this._gate;
  }

  private title(): string {
    const url = new URL(this._page.app.runtime.origin);
    return `Forgejo Ask isn't enabled on ${url.host}. Click to trust this site.`;
  }

  private buttons(): AskButtons {
    const source = this._page.source;
    const presence = new NoThreadPresence();
    return new AskButtons(this._page.app.runtime.document, source.reader, source.layout, this._page.threads.matcher, presence);
  }

  /** As on a trusted site: only on a PR or commit page, and only when it is ticked in the settings. */
  private pageButton(): PageAskButton | undefined {
    const location = this._page.location;
    if (location.kind === "file" || !this._page.startup.buttonPreferences.showsPageButton()) {
      return undefined;
    }

    const presence = new NoThreadPresence();
    const profiles = new PageProfiles();
    const profile = profiles.for(location);
    return new PageAskButton(this._page.app.runtime.document, presence, profile);
  }
}
