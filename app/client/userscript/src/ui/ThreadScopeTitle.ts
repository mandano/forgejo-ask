import type ThreadScopeDto from "../threads/ThreadScopeDto";

/** Names the page a group of threads belongs to: `owner/repo · PR #12`, `… · commit 1a2b3c4d5e` or `… · branch main`. */
export default class ThreadScopeTitle {
  /** Forgejo shows commit ids with this many characters. */
  public static readonly SHORT_SHA_LENGTH = 10;

  public format(scope: ThreadScopeDto): string {
    const repo = `${scope.owner}/${scope.repo}`;
    if (scope.kind === "pr") {
      return `${repo} · PR #${scope.number}`;
    }

    if (scope.kind === "commit") {
      const sha = this.short(scope.sha);
      return `${repo} · commit ${sha}`;
    }

    const ref = scope.refKind === "commit" ? this.short(scope.ref) : scope.ref;
    return `${repo} · ${scope.refKind} ${ref}`;
  }

  private short(sha: string): string {
    return sha.slice(0, ThreadScopeTitle.SHORT_SHA_LENGTH);
  }
}
