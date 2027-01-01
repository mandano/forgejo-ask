import OcticonBuilder from "./OcticonBuilder";
import type PanelElementsDto from "./PanelElementsDto";

/** Creates the panel's markup; `AskPanel` wires and updates it. */
export default class PanelBuilder {
  public static readonly ROOT_CLASS = "forgejo-ask-panel";

  public constructor(
    private readonly _document: Document,
    private readonly _icons: OcticonBuilder,
  ) {}

  public build(): PanelElementsDto {
    const root = this.element("div", PanelBuilder.ROOT_CLASS);
    root.setAttribute("role", "dialog");
    root.hidden = true;

    const header = this.element("div", "forgejo-ask-header");
    const title = this.element("span", "forgejo-ask-title");
    // `PanelMinimizer` sets its text.
    const notice = this.element("span", "forgejo-ask-notice");
    notice.hidden = true;
    const privacy = this.element("span", "forgejo-ask-private");
    privacy.textContent = "private · not posted to Forgejo";
    // `PanelPlacer` shows it and sets its arrow and label once the panel sits next to a line.
    const flip = this.button("forgejo-ask-icon forgejo-ask-flip", "");
    flip.hidden = true;
    const settings = this.button("forgejo-ask-icon forgejo-ask-settings", "");
    settings.title = "Settings";
    settings.setAttribute("aria-label", "Settings");
    const gear = this._icons.build(OcticonBuilder.GEAR);
    settings.append(gear);
    const close = this.button("forgejo-ask-icon forgejo-ask-close", "×");
    close.title = "Close (the thread is kept)";
    // `PanelMinimizer` sets its icon and label.
    const minimize = this.button("forgejo-ask-icon forgejo-ask-minimize", "");
    header.append(title, notice, privacy, flip, settings, minimize, close);

    const log = this.element("div", "forgejo-ask-log");
    const status = this.element("div", "forgejo-ask-status");
    status.hidden = true;

    const mode = this.element("div", "forgejo-ask-mode");
    const modeCaption = this.element("span", "forgejo-ask-mode-caption");
    modeCaption.textContent = "Agent sees:";
    const modeSelect = this._document.createElement("select");
    modeSelect.className = "forgejo-ask-mode-select";
    modeSelect.title = "What the agent may read for this thread. Fixed once you ask.";
    modeSelect.hidden = true;
    const modeLabel = this.element("span", "forgejo-ask-mode-label");
    const modelCaption = this.element("span", "forgejo-ask-mode-caption");
    modelCaption.textContent = "· Model:";
    const modelSelect = this._document.createElement("select");
    modelSelect.className = "forgejo-ask-mode-select";
    modelSelect.title = "Which model answers this thread, and where your code goes. Fixed once you ask.";
    modelSelect.hidden = true;
    const modelLabel = this.element("span", "forgejo-ask-mode-label");
    mode.append(modeCaption, modeSelect, modeLabel, modelCaption, modelSelect, modelLabel);
    const input = this._document.createElement("textarea");
    input.className = "forgejo-ask-input";
    input.rows = 3;
    input.placeholder = "Ask about this code… (Ctrl+Enter to send)";

    const actions = this.element("div", "forgejo-ask-actions");
    const send = this.button("ui primary tiny button", "Ask");
    const promote = this.button("ui basic tiny button", "Promote to comment");
    promote.title = "Puts the last answer into Forgejo's comment box on this line. Nothing is posted until you submit it.";
    promote.hidden = true;
    const resolve = this.button("ui basic tiny button", "Resolve (delete thread)");
    resolve.title = "Deletes this thread from this browser";
    actions.append(send, promote, resolve);

    root.append(header, log, status, mode, input, actions);
    return { root, title, notice, log, status, modeSelect, modeLabel, modelSelect, modelLabel, input, send, promote, flip, settings, minimize, close, resolve };
  }

  private element(tag: "div" | "span", className: string): HTMLElement {
    const element = this._document.createElement(tag);
    element.className = className;
    return element;
  }

  private button(className: string, label: string): HTMLButtonElement {
    const button = this._document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    return button;
  }
}
