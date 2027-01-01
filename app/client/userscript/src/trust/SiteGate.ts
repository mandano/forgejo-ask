import type AskTargetDto from "../request/AskTargetDto";
import type AskTargetListenerInterface from "../ui/AskTargetListenerInterface";
import type LockedBadgeListenerInterface from "../ui/LockedBadgeListenerInterface";
import type LockedPageInterface from "../ui/LockedPageInterface";
import type TrustDialogInterface from "../ui/TrustDialogInterface";
import type TrustDialogListenerInterface from "../ui/TrustDialogListenerInterface";
import type ClickedTargetDto from "./ClickedTargetDto";
import type SiteTrust from "./SiteTrust";
import type SiteTrustedListenerInterface from "./SiteTrustedListenerInterface";

/**
 * A page of a site the user hasn't trusted: grey buttons and a red badge that only open the trust
 * dialog. Trust takes them away and lets the page start as usual, without a reload.
 */
export default class SiteGate implements AskTargetListenerInterface, LockedBadgeListenerInterface, TrustDialogListenerInterface {
  private _listener: SiteTrustedListenerInterface | undefined;
  private _root: Element | undefined;
  private _clicked: ClickedTargetDto | undefined;

  public constructor(
    private readonly _trust: SiteTrust,
    private readonly _page: LockedPageInterface,
    private readonly _dialog: TrustDialogInterface,
  ) {}

  public listen(listener: SiteTrustedListenerInterface): void {
    this._listener = listener;
  }

  public start(root: Element): void {
    this._root = root;
    this._page.show(root);
  }

  public onAsk(target: AskTargetDto, anchor: Element | undefined): void {
    this._clicked = { target, anchor };
    this._dialog.open();
  }

  public onLockedBadge(): void {
    this._clicked = undefined;
    this._dialog.open();
  }

  public onTrust(): void {
    const root = this._root;
    if (root === undefined) {
      return;
    }

    this._trust.trust();
    this._page.remove();
    this._listener?.onTrusted(root, this._clicked);
  }

  public onSwitchOff(): void {
    this._trust.switchOff();
    this._page.remove();
  }
}
