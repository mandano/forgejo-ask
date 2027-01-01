import type RepoLocationDto from "./RepoLocationDto";

/**
 * Reads owner and repo from a commit page's path such as `/spike/p11/commit/23c0722`, or from a commit
 * opened in a PR's "Commits" tab, such as `/spike/demo/pulls/1/commits/23c0722`. The sha in the path may
 * be a short one, so `CommitShaReader` reads the full sha from the page.
 */
export default class CommitLocationParser {
  private static readonly PATTERN = /^\/([^/]+)\/([^/]+)\/(?:commit|pulls\/\d+\/commits)\/[0-9a-f]{7,64}\/?$/;

  public parse(pathname: string): RepoLocationDto | undefined {
    const match = CommitLocationParser.PATTERN.exec(pathname);
    if (match === null) {
      return undefined;
    }

    const [, owner, repo] = match;
    if (owner === undefined || repo === undefined) {
      return undefined;
    }

    return {
      owner: decodeURIComponent(owner),
      repo: decodeURIComponent(repo),
    };
  }
}
