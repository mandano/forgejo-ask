import type CommentFormListenerInterface from "../../src/ui/CommentFormListenerInterface";

/** Records the comment rows whose form opened. */
export default class CommentFormListener implements CommentFormListenerInterface {
  public readonly rows: Element[] = [];
  public requests = 0;

  public onCommentFormRequested(): void {
    this.requests++;
  }

  public onCommentForm(row: Element): void {
    this.rows.push(row);
  }
}
