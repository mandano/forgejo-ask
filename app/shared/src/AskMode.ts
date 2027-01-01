/**
 * What the agent may see for one thread. `diff`: only the diff with the PR's or commit's title and
 * description, or on a file view the file. `checkout`: a read-only worktree of the PR head, the
 * commit, or the file view's commit.
 */
type AskMode = "diff" | "checkout";

export default AskMode;
