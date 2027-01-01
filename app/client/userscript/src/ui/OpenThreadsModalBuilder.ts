import type OpenThreadRowDto from "./OpenThreadRowDto";
import type OpenThreadsGroupDto from "./OpenThreadsGroupDto";
import type OpenThreadsModalElementsDto from "./OpenThreadsModalElementsDto";
import OpenThreadsStyles from "./OpenThreadsStyles";
import type OpenThreadsViewDto from "./OpenThreadsViewDto";
import type ResolveButtonDto from "./ResolveButtonDto";
import SettingsStyles from "./SettingsStyles";

type ActionElements = Pick<OpenThreadsModalElementsDto, "close" | "clearAll" | "cancelClear">;

/** Creates the open threads popup's markup from a view, as text only; `OpenThreadsModal` wires it. */
export default class OpenThreadsModalBuilder {
  public static readonly TITLE = "Forgejo Ask: open threads";
  public static readonly INTRO =
    "Every thread in this browser, on every PR, commit and file view of this Forgejo. Resolving deletes the thread here and its session in the backend.";
  public static readonly EMPTY = "No open threads.";

  public constructor(private readonly _document: Document) {}

  /** `confirmingClear` shows the second step of "Clear all". */
  public build(root: ParentNode, view: OpenThreadsViewDto, confirmingClear: boolean): OpenThreadsModalElementsDto {
    const style = this._document.createElement("style");
    style.textContent = `${SettingsStyles.CSS}${OpenThreadsStyles.CSS}`;
    const backdrop = this.element("div", "backdrop");
    const dialog = this.element("div", "dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", OpenThreadsModalBuilder.TITLE);
    dialog.tabIndex = -1;
    const heading = this.element("h2", "");
    heading.textContent = OpenThreadsModalBuilder.TITLE;
    const intro = this.element("p", "note");
    intro.textContent = OpenThreadsModalBuilder.INTRO;
    dialog.append(heading, intro);

    const resolves: ResolveButtonDto[] = [];
    for (const group of view.groups) {
      const section = this.group(group, resolves);
      dialog.append(section);
    }

    if (view.count === 0) {
      const empty = this.element("p", "note");
      empty.textContent = OpenThreadsModalBuilder.EMPTY;
      dialog.append(empty);
    }

    const actions = this.actions(dialog, view.count, confirmingClear);
    backdrop.append(dialog);
    root.append(style, backdrop);
    return { dialog, resolves, ...actions };
  }

  private group(group: OpenThreadsGroupDto, resolves: ResolveButtonDto[]): HTMLFieldSetElement {
    const section = this._document.createElement("fieldset");
    const legend = this._document.createElement("legend");
    legend.textContent = group.title;
    const list = this._document.createElement("ul");
    for (const row of group.rows) {
      const item = this.row(row, resolves);
      list.append(item);
    }

    section.append(legend, list);
    return section;
  }

  private row(row: OpenThreadRowDto, resolves: ResolveButtonDto[]): HTMLLIElement {
    const item = this._document.createElement("li");
    const target = this.element("div", "target");
    const link = this._document.createElement("a");
    link.href = row.url;
    link.textContent = row.label;
    const meta = this.element("span", "meta");
    meta.textContent = row.meta;
    target.append(link, meta);
    const resolve = this.button("Resolve");
    resolve.title = "Delete this thread here and its session in the backend.";
    item.append(target, resolve);
    resolves.push({ key: row.key, button: resolve });
    return item;
  }

  private actions(dialog: HTMLElement, count: number, confirmingClear: boolean): ActionElements {
    const actions = this.element("div", "actions");
    dialog.append(actions);
    if (confirmingClear && count > 0) {
      const question = this.element("span", "confirm");
      question.textContent = `Delete all ${count} ${count === 1 ? "thread" : "threads"} and their backend sessions?`;
      const cancelClear = this.button("Cancel");
      const clearAll = this.button("Delete all");
      clearAll.className = "danger";
      actions.append(question, cancelClear, clearAll);
      return { clearAll, cancelClear };
    }

    const close = this.button("Close");
    if (count === 0) {
      actions.append(close);
      return { close };
    }

    const clearAll = this.button("Clear all");
    actions.append(clearAll, close);
    return { close, clearAll };
  }

  private button(text: string): HTMLButtonElement {
    const button = this._document.createElement("button");
    button.type = "button";
    button.textContent = text;
    return button;
  }

  private element(tag: "div" | "h2" | "p" | "span", className: string): HTMLElement {
    const element = this._document.createElement(tag);
    element.className = className;
    return element;
  }
}
