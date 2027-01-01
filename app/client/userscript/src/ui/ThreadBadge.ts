import type AskTargetDto from "../request/AskTargetDto";
import type AskTargetLabel from "./AskTargetLabel";
import type BadgeListenerInterface from "./BadgeListenerInterface";
import type OpenThreadsListenerInterface from "./OpenThreadsListenerInterface";

/**
 * A small fixed badge with the number of open threads on this PR; click it for the list, with
 * orphaned threads last and an entry for the threads of every page at the end.
 */
export default class ThreadBadge {
  public static readonly ROOT_CLASS = "forgejo-ask-badge";
  public static readonly ORPHANED_HEADING_CLASS = "forgejo-ask-badge-heading";
  public static readonly ORPHANED_HEADING = "Orphaned: line not found";
  public static readonly ALL_CLASS = "forgejo-ask-badge-all";
  public static readonly ALL_LABEL = "All open threads…";
  private readonly _root: HTMLElement;
  private readonly _toggle: HTMLButtonElement;
  private readonly _list: HTMLElement;
  private _listener: BadgeListenerInterface | undefined;
  private _allListener: OpenThreadsListenerInterface | undefined;

  public constructor(
    private readonly _document: Document,
    private readonly _label: AskTargetLabel,
  ) {
    this._root = this._document.createElement("div");
    this._root.className = ThreadBadge.ROOT_CLASS;
    this._root.hidden = true;
    this._toggle = this._document.createElement("button");
    this._toggle.type = "button";
    this._toggle.className = "forgejo-ask-badge-toggle";
    this._toggle.addEventListener("click", () => this.toggleList());
    this._list = this._document.createElement("ul");
    this._list.className = "forgejo-ask-badge-list";
    this._list.hidden = true;
    this._root.append(this._toggle, this._list);
    this._document.body.append(this._root);
  }

  public listen(listener: BadgeListenerInterface): void {
    this._listener = listener;
  }

  /** The list's last entry opens every open thread in this browser, on any page. */
  public listenAll(listener: OpenThreadsListenerInterface): void {
    this._allListener = listener;
  }

  public update(targets: AskTargetDto[]): void {
    this._root.hidden = targets.length === 0;
    this._toggle.textContent = `Ask: ${targets.length} open ${targets.length === 1 ? "thread" : "threads"}`;

    const items: HTMLElement[] = [];
    const orphans: HTMLElement[] = [];
    for (const target of targets) {
      const item = this.item(target);
      if (target.orphaned === true) {
        orphans.push(item);
      } else {
        items.push(item);
      }
    }

    if (orphans.length > 0) {
      const heading = this.heading();
      items.push(heading, ...orphans);
    }

    const all = this.allItem();
    items.push(all);
    this._list.replaceChildren(...items);
  }

  private allItem(): HTMLElement {
    const item = this._document.createElement("li");
    item.className = ThreadBadge.ALL_CLASS;
    const button = this._document.createElement("button");
    button.type = "button";
    button.textContent = ThreadBadge.ALL_LABEL;
    button.addEventListener("click", () => this.openAll());
    item.append(button);
    return item;
  }

  private openAll(): void {
    this._list.hidden = true;
    this._allListener?.onOpenThreads();
  }

  /** Threads whose line is gone are listed last, under their own heading. */
  private heading(): HTMLElement {
    const heading = this._document.createElement("li");
    heading.className = ThreadBadge.ORPHANED_HEADING_CLASS;
    heading.textContent = ThreadBadge.ORPHANED_HEADING;
    return heading;
  }

  private item(target: AskTargetDto): HTMLElement {
    const item = this._document.createElement("li");
    const button = this._document.createElement("button");
    button.type = "button";
    button.textContent = this._label.format(target);
    button.addEventListener("click", () => this.open(target));
    item.append(button);
    return item;
  }

  private open(target: AskTargetDto): void {
    this._list.hidden = true;
    this._listener?.onOpenThread(target);
  }

  private toggleList(): void {
    this._list.hidden = !this._list.hidden;
  }
}
