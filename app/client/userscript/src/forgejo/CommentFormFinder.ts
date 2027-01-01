import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import ForgejoSelectors from "./ForgejoSelectors";

/**
 * Reads the comment row Forgejo inserts below a code row: the text box of an open form, or the
 * reply button of an existing conversation.
 */
export default class CommentFormFinder {
  public constructor(private readonly _view: Window & typeof globalThis) {}

  public textarea(commentButton: Element, side: LineAnchorDto["side"]): HTMLTextAreaElement | undefined {
    const textarea = this.cell(commentButton, side)?.querySelector(ForgejoSelectors.COMMENT_TEXTAREA);
    return textarea instanceof this._view.HTMLTextAreaElement ? textarea : undefined;
  }

  public replyButton(commentButton: Element, side: LineAnchorDto["side"]): HTMLElement | undefined {
    const reply = this.cell(commentButton, side)?.querySelector(ForgejoSelectors.REPLY_BUTTON);
    return reply instanceof this._view.HTMLElement ? reply : undefined;
  }

  private cell(commentButton: Element, side: LineAnchorDto["side"]): Element | undefined {
    const row = commentButton.closest(ForgejoSelectors.ROW);
    const next = row?.nextElementSibling ?? null;
    if (next === null || !next.matches(ForgejoSelectors.COMMENT_ROW)) {
      return undefined;
    }

    const selector = side === "left" ? ForgejoSelectors.COMMENT_CELL_LEFT : ForgejoSelectors.COMMENT_CELL_RIGHT;
    return next.querySelector(selector) ?? undefined;
  }
}
