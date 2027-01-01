import type TargetKind from "@forgejo-ask/shared/TargetKind";

/** Where the reviewer's working copy stands, for the agent's prompt. Paths are relative to the folder. */
type WorkingCopyStateDto = {
  /** The checked-out commit; missing in a repository without commits. */
  head?: string;
  /** The checked-out branch; missing when the head is detached. */
  branch?: string;
  /** Tracked files with uncommitted changes, at most `WorkingCopyStateReader.MAX_CHANGED`. */
  changedFiles: string[];
  /** Whether more tracked files have changes than `changedFiles` lists. */
  moreChanged: boolean;
  /** What the question is about, which names the commit below. */
  targetKind: TargetKind;
  /** The commit the question is about (for a PR, its head on Forgejo); missing when Forgejo couldn't be asked. */
  targetCommit?: string;
};

export default WorkingCopyStateDto;
