import type PanelElementsDto from "./PanelElementsDto";
import type PanelRestoreListenerInterface from "./PanelRestoreListenerInterface";

/**
 * Collapses the panel to its header line and back. Minimizing only hides the other parts with a
 * class: the thread's text stays in place and an answer keeps arriving. While minimized, a notice in
 * the header tells that an answer is still arriving, or shows the panel's status, such as an error.
 */
export default class PanelMinimizer {
  public static readonly MINIMIZED_CLASS = "forgejo-ask-minimized";
  public static readonly STATUS_CLASS = "forgejo-ask-notice-status";
  public static readonly ANSWERING = "answering…";
  private static readonly MINIMIZE_ICON = "−";
  private static readonly RESTORE_ICON = "□";

  private _minimized = false;
  private _busy = false;
  private _status = "";
  private _listener: PanelRestoreListenerInterface | undefined;

  public constructor(private readonly _elements: PanelElementsDto) {
    this._elements.minimize.addEventListener("click", () => this.toggle());
    this._elements.title.addEventListener("click", () => this.restore());
    this.update();
  }

  public get isMinimized(): boolean {
    return this._minimized;
  }

  public listen(listener: PanelRestoreListenerInterface): void {
    this._listener = listener;
  }

  public minimize(): void {
    this._minimized = true;
    this.update();
  }

  public expand(): void {
    this._minimized = false;
    this.update();
  }

  /** What the notice shows while minimized: an arriving answer, else the status unless it is empty. */
  public setActivity(busy: boolean, status: string): void {
    this._busy = busy;
    this._status = status;
    this.update();
  }

  private toggle(): void {
    if (this._minimized) {
      this.restore();
      return;
    }

    this.minimize();
  }

  private restore(): void {
    if (!this._minimized) {
      return;
    }

    this.expand();
    this._listener?.onRestore();
    this._elements.input.focus();
  }

  private update(): void {
    const button = this._elements.minimize;
    const label = this._minimized ? "Restore" : "Minimize";
    this._elements.root.classList.toggle(PanelMinimizer.MINIMIZED_CLASS, this._minimized);
    button.textContent = this._minimized ? PanelMinimizer.RESTORE_ICON : PanelMinimizer.MINIMIZE_ICON;
    button.title = label;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-expanded", this._minimized ? "false" : "true");
    this.updateNotice();
  }

  private updateNotice(): void {
    const notice = this._elements.notice;
    const text = this._busy ? PanelMinimizer.ANSWERING : this._status;
    notice.textContent = text;
    // A long error is cut off in the header; its tooltip holds all of it.
    notice.title = text;
    notice.classList.toggle(PanelMinimizer.STATUS_CLASS, !this._busy);
    notice.hidden = !this._minimized || text === "";
  }
}
