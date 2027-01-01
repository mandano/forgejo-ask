import AskButtons from "./AskButtons";
import PageAskButton from "./PageAskButton";

/**
 * Greys out the Ask buttons of a site that isn't trusted. They aren't `disabled`: such a button gets
 * no click and, in some browsers, no tooltip, and a click has to open the trust dialog.
 */
export default class ButtonLocker {
  public static readonly LOCKED_CLASS = "forgejo-ask-locked";
  private static readonly BUTTONS = `.${AskButtons.BUTTON_CLASS}, .${AskButtons.FILE_BUTTON_CLASS}, .${PageAskButton.BUTTON_CLASS}`;

  public constructor(
    private readonly _document: Document,
    private readonly _title: string,
  ) {}

  public lock(root: ParentNode): void {
    for (const button of root.querySelectorAll(ButtonLocker.BUTTONS)) {
      button.classList.add(ButtonLocker.LOCKED_CLASS);
      button.setAttribute("aria-disabled", "true");
      button.setAttribute("title", this._title);
    }
  }

  /** For the page button, which sits outside the diff. */
  public lockAll(): void {
    this.lock(this._document);
  }

  public removeAll(): void {
    for (const button of this._document.querySelectorAll(`.${ButtonLocker.LOCKED_CLASS}`)) {
      button.remove();
    }
  }
}
