import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import type ToolCallLabel from "./ToolCallLabel";

/**
 * Creates the collapsed list of the agent's tool calls. The panel is redrawn with every piece of an
 * answer, so the list remembers which arrays the user expanded; a thread keeps an answer's array.
 */
export default class ToolCallList {
  private readonly _expanded = new WeakSet<ToolCallDto[]>();

  public constructor(
    private readonly _document: Document,
    private readonly _label: ToolCallLabel,
  ) {}

  public render(calls: ToolCallDto[]): HTMLElement {
    const details = this._document.createElement("details");
    details.className = "forgejo-ask-tools";
    const summary = this._document.createElement("summary");
    summary.textContent = this._label.summary(calls);
    summary.addEventListener("click", (event) => this.toggle(event, details, calls));
    const items = calls.map((call) => this.item(call));
    const list = this._document.createElement("ul");
    list.append(...items);
    details.append(summary, list);
    if (this._expanded.has(calls)) {
      details.setAttribute("open", "");
    }

    return details;
  }

  /** Replaces the browser's own toggling, whose event comes too late if an answer redraws the panel first. */
  private toggle(event: Event, details: HTMLElement, calls: ToolCallDto[]): void {
    event.preventDefault();
    if (this._expanded.delete(calls)) {
      details.removeAttribute("open");
      return;
    }

    this._expanded.add(calls);
    details.setAttribute("open", "");
  }

  private item(call: ToolCallDto): HTMLElement {
    const item = this._document.createElement("li");
    item.textContent = this._label.call(call);
    if (call.denied === true) {
      item.className = "forgejo-ask-tool-denied";
    }

    return item;
  }
}
