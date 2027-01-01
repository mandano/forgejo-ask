import type OpenThreadsForm from "../app/OpenThreadsForm";
import type ModalHostInterface from "./ModalHostInterface";
import type ModalMountDto from "./ModalMountDto";
import type OpenThreadsListenerInterface from "./OpenThreadsListenerInterface";
import type OpenThreadsModalBuilder from "./OpenThreadsModalBuilder";
import type OpenThreadsModalElementsDto from "./OpenThreadsModalElementsDto";
import type ThreadsRemovedListenerInterface from "./ThreadsRemovedListenerInterface";

/**
 * The popup with every open thread in this browser. Like the settings popup it is built only when
 * opened and removed from the page when closed. It is drawn again after each Resolve or Clear all,
 * and tells the page which threads went, so the page's buttons and panel stay in step.
 */
export default class OpenThreadsModal implements OpenThreadsListenerInterface {
  /** Its host's class, distinct from the settings popup's, so both can be found in the page. */
  public static readonly HOST_CLASS = "forgejo-ask-threads-host";

  private _mount: ModalMountDto | undefined;
  private _confirmingClear = false;
  private _listener: ThreadsRemovedListenerInterface | undefined;

  public constructor(
    private readonly _document: Document,
    private readonly _host: ModalHostInterface,
    private readonly _builder: OpenThreadsModalBuilder,
    private readonly _form: OpenThreadsForm,
  ) {}

  public get isOpen(): boolean {
    return this._mount !== undefined;
  }

  public listen(listener: ThreadsRemovedListenerInterface): void {
    this._listener = listener;
  }

  public onOpenThreads(): void {
    if (this._mount !== undefined) {
      return;
    }

    const mount = this._host.create();
    this._mount = mount;
    this._confirmingClear = false;
    this._document.body.append(mount.host);
    this.render();
  }

  public close(): void {
    this._mount?.host.remove();
    this._mount = undefined;
  }

  private render(): void {
    const mount = this._mount;
    if (mount === undefined) {
      return;
    }

    mount.root.replaceChildren();
    const view = this._form.view();
    const elements = this._builder.build(mount.root, view, this._confirmingClear);
    this.wire(elements);
    elements.dialog.focus();
  }

  private wire(elements: OpenThreadsModalElementsDto): void {
    elements.dialog.addEventListener("keydown", (event) => this.onKeyDown(event));
    elements.close?.addEventListener("click", () => this.close());
    elements.cancelClear?.addEventListener("click", () => this.confirmClear(false));
    elements.clearAll?.addEventListener("click", () => this.onClearAll());
    for (const resolve of elements.resolves) {
      resolve.button.addEventListener("click", () => this.resolve(resolve.key));
    }
  }

  private resolve(key: string): void {
    const keys = this._form.resolve(key);
    this._listener?.onThreadsRemoved(keys);
    this.render();
  }

  /** The first click asks; the second, on "Delete all", clears. */
  private onClearAll(): void {
    if (this._confirmingClear) {
      this.clearAll();
      return;
    }

    this.confirmClear(true);
  }

  private confirmClear(confirming: boolean): void {
    this._confirmingClear = confirming;
    this.render();
  }

  private clearAll(): void {
    const keys = this._form.clearAll();
    this._confirmingClear = false;
    this._listener?.onThreadsRemoved(keys);
    this.render();
  }

  private onKeyDown(event: KeyboardEvent): void {
    // Keys in the popup must not trigger Forgejo's keyboard shortcuts.
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
    }
  }
}
