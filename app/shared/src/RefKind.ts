/** What a file view shows the file at: a branch, a tag or a fixed commit (`/src/{branch|tag|commit}/…`). */
type RefKind = "branch" | "tag" | "commit";

export default RefKind;
