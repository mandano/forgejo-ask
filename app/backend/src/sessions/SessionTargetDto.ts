import type RefKind from "@forgejo-ask/shared/RefKind";

/**
 * What an agent session is about, as its record keeps it: the target's identity without its text.
 * A follow-up continues the session only for the same repository and the same identity. A file
 * view's session follows its branch or tag, as its thread does; the record's `sha` says which commit it reads.
 */
type SessionTargetDto =
  | { kind: "pr"; pr: number }
  | { kind: "commit"; sha: string }
  | { kind: "file"; refKind: RefKind; ref: string };

export default SessionTargetDto;
