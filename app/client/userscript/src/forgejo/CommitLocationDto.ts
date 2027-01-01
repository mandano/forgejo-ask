/** A single commit's page (`/{owner}/{repo}/commit/{sha}`, or `/{owner}/{repo}/pulls/{n}/commits/{sha}`). */
type CommitLocationDto = {
  kind: "commit";
  owner: string;
  repo: string;
  /** The full sha, read from the page: the URL may hold a short one. */
  sha: string;
};

export default CommitLocationDto;
