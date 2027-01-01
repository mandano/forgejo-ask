import type RefKind from "@forgejo-ask/shared/RefKind";

/**
 * The page a stored thread belongs to, read back from its storage key. A file view's scope has no
 * path: its threads carry it as `filePath`, so one scope holds the threads of every file on that ref.
 */
type ThreadScopeDto =
  | { kind: "pr"; owner: string; repo: string; number: number }
  | { kind: "commit"; owner: string; repo: string; sha: string }
  | { kind: "file"; owner: string; repo: string; refKind: RefKind; ref: string };

export default ThreadScopeDto;
