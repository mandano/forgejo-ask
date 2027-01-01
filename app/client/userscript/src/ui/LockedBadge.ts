import type LockedBadgeListenerInterface from "./LockedBadgeListenerInterface";
import ThreadBadge from "./ThreadBadge";

/**
 * "Not trusted", where the thread badge sits on a trusted site. It only informs: the page could draw
 * one like it, so what counts is the list in the userscript manager's storage.
 */
export default class LockedBadge {
  public static readonly LOCKED_CLASS = "forgejo-ask-badge-locked";
  public static readonly LABEL = "⊘ Not trusted";

  private _root: HTMLElement | undefined;
  private _listener: LockedBadgeListenerInterface | undefined;

  public constructor(
    private readonly _document: Document,
    private readonly _title: string,
  ) {}

  public listen(listener: LockedBadgeListenerInterface): void {
    this._listener = listener;
  }

  public show(): void {
    if (this._root !== undefined) {
      return;
    }

    const root = this._document.createElement("div");
    root.className = `${ThreadBadge.ROOT_CLASS} ${LockedBadge.LOCKED_CLASS}`;
    const button = this._document.createElement("button");
    button.type = "button";
    button.className = "forgejo-ask-badge-toggle";
    button.textContent = LockedBadge.LABEL;
    button.title = this._title;
    button.addEventListener("click", () => this._listener?.onLockedBadge());
    root.append(button);
    this._document.body.append(root);
    this._root = root;
  }

  public remove(): void {
    this._root?.remove();
    this._root = undefined;
  }
}
