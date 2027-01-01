import type RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import ThreadKey from "./ThreadKey";
import type ThreadScopeDto from "./ThreadScopeDto";

/**
 * Reads owner, repository and page back from a storage key that `ThreadKey` built:
 * `{owner}/{repo}:{pr}:…`, `{owner}/{repo}:commit:{sha}:…` or `{owner}/{repo}:src:{refKind}:{ref}:…`.
 * Owner and repository names hold neither `/` nor `:`, and a git ref holds no `:`.
 */
export default class ThreadScopeParser {
  private static readonly PATTERN = /^([^/:]+)\/([^/:]+):(?:(\d+)|commit:([0-9a-f]+)|src:([a-z]+):([^:]+)):./;

  public constructor(private readonly _refKinds: RefKindGuard) {}

  public parse(key: string): ThreadScopeDto | undefined {
    if (!key.startsWith(ThreadKey.NAMESPACE)) {
      return undefined;
    }

    const rest = key.slice(ThreadKey.NAMESPACE.length);
    const match = ThreadScopeParser.PATTERN.exec(rest);
    if (match === null) {
      return undefined;
    }

    const [, owner, repo, number, sha, kind, ref] = match;
    if (owner === undefined || repo === undefined) {
      return undefined;
    }

    if (number !== undefined) {
      return { kind: "pr", owner, repo, number: Number(number) };
    }

    if (sha !== undefined) {
      return { kind: "commit", owner, repo, sha };
    }

    const refKind = this._refKinds.check(kind);
    if (refKind === undefined || ref === undefined) {
      return undefined;
    }

    return { kind: "file", owner, repo, refKind, ref };
  }
}
