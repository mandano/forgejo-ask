export default interface CommentFormListenerInterface {
  /** The user clicked "+" or "Reply"; Forgejo may still have to load the form. */
  onCommentFormRequested(): void;
  /** A comment form of Forgejo's opened in this comment row. */
  onCommentForm(row: Element): void;
}
