/** Accepts a full commit sha: 40 (SHA-1) or 64 (SHA-256) lowercase hex digits. It ends up in a git refspec. */
export default class CommitShaPolicy {
  private static readonly PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;

  public isValid(sha: string): boolean {
    return CommitShaPolicy.PATTERN.test(sha);
  }
}
