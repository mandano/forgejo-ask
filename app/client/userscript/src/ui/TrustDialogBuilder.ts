import SettingsStyles from "./SettingsStyles";
import type TrustDialogElementsDto from "./TrustDialogElementsDto";

/** Creates the trust dialog's markup, as text only; `TrustDialog` wires it. */
export default class TrustDialogBuilder {
  public static readonly TITLE = "Forgejo Ask: trust this site?";
  public static readonly NOTE = "Forgejo Ask will send this page's code and your questions to your local backend.";
  private static readonly CSS = `
.dialog:focus { outline: none; }
p { margin: 0; }
strong { overflow-wrap: anywhere; }
button.primary { border-color: transparent; background: var(--color-primary, #4183c4); color: var(--color-primary-contrast, #fff); }
button.primary:hover, button.primary:focus { background: var(--color-primary-hover, #1678c2); color: var(--color-primary-contrast, #fff); }
`;

  public constructor(private readonly _document: Document) {}

  public build(root: ParentNode, origin: string): TrustDialogElementsDto {
    const style = this._document.createElement("style");
    style.textContent = `${SettingsStyles.CSS}${TrustDialogBuilder.CSS}`;
    const backdrop = this._document.createElement("div");
    backdrop.className = "backdrop";
    const dialog = this._document.createElement("div");
    dialog.className = "dialog";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", TrustDialogBuilder.TITLE);
    dialog.tabIndex = -1;
    const heading = this._document.createElement("h2");
    heading.textContent = TrustDialogBuilder.TITLE;
    const question = this.question(origin);
    const note = this._document.createElement("p");
    note.className = "note";
    note.textContent = TrustDialogBuilder.NOTE;

    const actions = this._document.createElement("div");
    actions.className = "actions";
    const cancel = this.button("Cancel");
    const switchOff = this.button("Off on this site");
    switchOff.title = "Hide Forgejo Ask on this site. The settings popup switches it back on.";
    const trust = this.button("Trust");
    trust.className = "primary";
    actions.append(cancel, switchOff, trust);
    dialog.append(heading, question, note, actions);
    backdrop.append(dialog);
    root.append(style, backdrop);
    return { dialog, trust, switchOff, cancel };
  }

  private question(origin: string): HTMLElement {
    const question = this._document.createElement("p");
    const name = this._document.createElement("strong");
    name.textContent = origin;
    question.append("Do you want to trust ", name, "?");
    return question;
  }

  private button(text: string): HTMLButtonElement {
    const button = this._document.createElement("button");
    button.type = "button";
    button.textContent = text;
    return button;
  }
}
