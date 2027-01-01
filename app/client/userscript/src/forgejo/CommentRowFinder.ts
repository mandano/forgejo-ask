import ForgejoSelectors from "./ForgejoSelectors";

/** Finds the row Forgejo inserts below a code row for its comment form or conversation. */
export default class CommentRowFinder {
  /** The comment row directly below a code row. */
  public below(codeRow: Element): Element | undefined {
    const next = codeRow.nextElementSibling;
    return next !== null && next.matches(ForgejoSelectors.COMMENT_ROW) ? next : undefined;
  }

  /** The comment row in which a click on this "+" or "Reply" button opens a form; Forgejo may insert it only after the click. */
  public openedBy(button: Element): Element | undefined {
    if (button.matches(ForgejoSelectors.REPLY_BUTTON)) {
      return button.closest(ForgejoSelectors.COMMENT_ROW) ?? undefined;
    }

    const codeRow = button.closest(ForgejoSelectors.ROW);
    return codeRow === null ? undefined : this.below(codeRow);
  }

  /** Whether the row shows a comment form. A conversation's reply form is there from the start, but hidden. */
  public hasShownForm(row: Element): boolean {
    const textareas = row.querySelectorAll(ForgejoSelectors.COMMENT_TEXTAREA);
    return Array.from(textareas).some((textarea) => this.isFormShown(textarea));
  }

  /** Forgejo's editor hides the text box itself, so the form around it is measured. */
  private isFormShown(textarea: Element): boolean {
    const form = textarea.closest("form") ?? textarea;
    const box = form.getBoundingClientRect();
    return box.height > 0;
  }
}
