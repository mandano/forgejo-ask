import type ModalHostInterface from "./ModalHostInterface";
import type ModalMountDto from "./ModalMountDto";
import type TrustDialogBuilder from "./TrustDialogBuilder";
import type TrustDialogInterface from "./TrustDialogInterface";
import type TrustDialogListenerInterface from "./TrustDialogListenerInterface";

/**
 * "Do you want to trust this website?" It is the only place that grants trust, and it takes only
 * real clicks: a click made by the page's scripts has `isTrusted` false. The dialog itself gets the
 * focus, not Trust, so an Enter meant for the page can't grant it either.
 */
export default class TrustDialog implements TrustDialogInterface {
  /** Its host's class, distinct from the other popups', so it can be found in the page. */
  public static readonly HOST_CLASS = "forgejo-ask-trust-host";

  private _mount: ModalMountDto | undefined;
  private _listener: TrustDialogListenerInterface | undefined;

  public constructor(
    private readonly _document: Document,
    private readonly _host: ModalHostInterface,
    private readonly _builder: TrustDialogBuilder,
    private readonly _origin: string,
  ) {}

  public get isOpen(): boolean {
    return this._mount !== undefined;
  }

  public listen(listener: TrustDialogListenerInterface): void {
    this._listener = listener;
  }

  public open(): void {
    if (this._mount !== undefined) {
      return;
    }

    const mount = this._host.create();
    this._mount = mount;
    const elements = this._builder.build(mount.root, this._origin);
    elements.dialog.addEventListener("keydown", (event) => this.onKeyDown(event));
    elements.trust.addEventListener("click", (event) => this.onTrust(event));
    elements.switchOff.addEventListener("click", (event) => this.onSwitchOff(event));
    elements.cancel.addEventListener("click", () => this.close());
    this._document.body.append(mount.host);
    elements.dialog.focus();
  }

  public close(): void {
    this._mount?.host.remove();
    this._mount = undefined;
  }

  private onTrust(event: Event): void {
    if (!event.isTrusted) {
      return;
    }

    this.close();
    this._listener?.onTrust();
  }

  private onSwitchOff(event: Event): void {
    if (!event.isTrusted) {
      return;
    }

    this.close();
    this._listener?.onSwitchOff();
  }

  private onKeyDown(event: KeyboardEvent): void {
    // Keys in the dialog must not trigger Forgejo's keyboard shortcuts.
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
    }
  }
}
