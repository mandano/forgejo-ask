/**
 * What the agent may see for one thread. `diff`: only the diff with the PR's or commit's title and
 * description, or on a file view the file. `checkout`: a read-only worktree of the PR head, the
 * commit, or the file view's commit. `working-copy`: the reviewer's own local
 * folder as it is, limited to the files git tracks (opt-in on the backend).
 */
type AskMode = "diff" | "checkout" | "working-copy";

export default AskMode;
