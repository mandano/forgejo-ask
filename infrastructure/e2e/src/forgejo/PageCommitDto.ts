/**
 * A browser project's branch for the commit page and file view specs: a name with `/`, which makes
 * a file view's URL ambiguous, and the full sha of its one commit on top of `main`.
 */
type PageCommitDto = {
  branch: string;
  sha: string;
};

export default PageCommitDto;
