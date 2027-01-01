/**
 * A browser project's PR for the anchoring spec. Its head branch starts at `firstCommit`; the spec
 * force-pushes `secondCommit`, a rewrite of the same file, and back.
 */
type AnchoringPullRequestDto = {
  number: number;
  branch: string;
  firstCommit: string;
  secondCommit: string;
};

export default AnchoringPullRequestDto;
