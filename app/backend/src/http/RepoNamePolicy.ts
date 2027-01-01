/**
 * Accepts `owner/name` as Forgejo allows it. The name ends up in a clone URL and a cache path,
 * so anything else, including `.` and `..` segments, is rejected.
 */
export default class RepoNamePolicy {
  private static readonly PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

  public isValid(repo: string): boolean {
    if (!RepoNamePolicy.PATTERN.test(repo)) {
      return false;
    }

    const segments = repo.split("/");
    return segments.every((segment) => this.isPlainSegment(segment));
  }

  private isPlainSegment(segment: string): boolean {
    return segment !== "." && segment !== ".." && !segment.startsWith("-");
  }
}
