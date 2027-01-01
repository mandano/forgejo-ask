import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type DiffRowReader from "./DiffRowReader";
import ForgejoSelectors from "./ForgejoSelectors";

/** Finds Forgejo's own "+" comment button of a line. */
export default class CommentButtonLocator {
  public constructor(
    private readonly _view: Window & typeof globalThis,
    private readonly _reader: DiffRowReader,
  ) {}

  /** `undefined` when the file or line isn't on the page, or Forgejo shows no "+" (signed out). */
  public find(filePath: string, line: LineAnchorDto): HTMLElement | undefined {
    const fileBoxes = this._view.document.querySelectorAll(ForgejoSelectors.FILE_BOX);
    for (const fileBox of fileBoxes) {
      const file = this._reader.fileTarget(fileBox);
      const button = file?.filePath === filePath ? this.buttonIn(fileBox, line) : undefined;
      if (button !== undefined) {
        return button;
      }
    }

    return undefined;
  }

  private buttonIn(fileBox: Element, line: LineAnchorDto): HTMLElement | undefined {
    const number = String(line.number);
    const buttons = fileBox.querySelectorAll(ForgejoSelectors.COMMENT_BUTTON);
    for (const button of buttons) {
      const side = button.getAttribute(ForgejoSelectors.COMMENT_BUTTON_SIDE_ATTRIBUTE);
      const index = button.getAttribute(ForgejoSelectors.COMMENT_BUTTON_LINE_ATTRIBUTE);
      if (side === line.side && index === number && button instanceof this._view.HTMLElement) {
        return button;
      }
    }

    return undefined;
  }
}
