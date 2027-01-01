/** A question about a single commit (`/{owner}/{repo}/commit/{sha}`). */
type CommitTargetDto = {
  kind: "commit";
  /** The commit's full sha: 40 or 64 lowercase hex digits. */
  sha: string;
  /** The first line of the commit message. */
  title: string;
  /** The rest of the commit message; empty when it has only a title. */
  message: string;
};

export default CommitTargetDto;
