/**
 * - `filled`: the comment box is open and holds the draft
 * - `no-button`: Forgejo shows no "+" for the line (signed out, archived repo, or the line isn't on the page)
 * - `not-opened`: the comment box didn't appear in time
 */
type CommentFillResult = "filled" | "no-button" | "not-opened";

export default CommentFillResult;
