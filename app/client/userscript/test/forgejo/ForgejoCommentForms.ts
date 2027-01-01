/**
 * Stands in for Forgejo 15.0.11's own click handlers (`web_src/js/features/repo-issue.js`):
 * "+" inserts a comment row after the code row and loads the form from the server, which here
 * arrives on `respond()`; "Reply" shows the conversation's hidden form at once.
 */
export default class ForgejoCommentForms {
  public plusClicks = 0;
  public replyClicks = 0;
  private readonly _pending: Element[] = [];

  public constructor(private readonly _document: Document) {
    this._document.addEventListener("click", (event) => this.onClick(event));
  }

  /** The server's answer: every requested form appears. */
  public respond(): void {
    for (const cell of this._pending.splice(0)) {
      cell.innerHTML = '<div class="comment-code-cloud"><form class="ui form"><textarea name="content"></textarea></form></div>';
    }
  }

  private onClick(event: Event): void {
    const target = event.target;
    if (target === null || !("closest" in target) || typeof target.closest !== "function") {
      return;
    }

    const plus: unknown = target.closest("button.add-code-comment");
    const reply: unknown = target.closest("button.comment-form-reply");
    if (this.isElement(plus)) {
      this.plusClicks++;
      this.openForm(plus);
    } else if (this.isElement(reply)) {
      this.replyClicks++;
      reply.parentElement?.querySelector(".comment-form")?.classList.remove("tw-hidden");
    }
  }

  private openForm(plus: Element): void {
    const row = plus.closest("tr");
    if (row === null) {
      return;
    }

    const side = plus.getAttribute("data-side") ?? "right";
    const isSplit = plus.closest(".code-diff-split") !== null;
    let commentRow = row.nextElementSibling;
    if (commentRow === null || !commentRow.classList.contains("add-comment")) {
      commentRow = this._document.createElement("tr");
      commentRow.className = "add-comment";
      commentRow.innerHTML = isSplit
        ? '<td class="add-comment-left" colspan="4"></td><td class="add-comment-right" colspan="4"></td>'
        : '<td class="add-comment-left add-comment-right" colspan="5"></td>';
      row.after(commentRow);
    }

    const cell = commentRow.querySelector(`.add-comment-${side}`);
    if (cell !== null && cell.querySelector(".comment-code-cloud") === null) {
      this._pending.push(cell);
    }
  }

  private isElement(value: unknown): value is Element {
    return typeof value === "object" && value !== null && "getAttribute" in value;
  }
}
