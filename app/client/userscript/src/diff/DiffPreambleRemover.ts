/**
 * Cuts off what comes before the first `diff --git` line. Forgejo starts a root commit's `.diff`
 * with a `commit {sha}` / `Author:` / `Date:` / message header; other diffs start with the first file.
 */
export default class DiffPreambleRemover {
  private static readonly FILE_START = "diff --git ";

  public remove(rawDiff: string): string {
    if (rawDiff.startsWith(DiffPreambleRemover.FILE_START)) {
      return rawDiff;
    }

    const index = rawDiff.indexOf(`\n${DiffPreambleRemover.FILE_START}`);
    return index === -1 ? "" : rawDiff.slice(index + 1);
  }
}
