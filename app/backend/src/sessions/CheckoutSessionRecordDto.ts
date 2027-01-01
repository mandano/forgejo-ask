import type SessionTargetDto from "./SessionTargetDto";

/**
 * A `checkout` session: which repository and worktree it reads, so `DELETE /v1/sessions/{sessionId}` can delete
 * the worktree and the bare clone once no session uses them. Records written before modes
 * existed have no `mode` and are read as this kind.
 */
type CheckoutSessionRecordDto = {
  sessionId: string;
  mode: "checkout";
  /** The repository's key (`ForgejoInstances.keyOf`). */
  repo: string;
  /** What the session is about. Records from before commit and file questions have only a PR number in `pr` instead, and are read as PR records. */
  target: SessionTargetDto;
  sha: string;
  worktree: string;
  /** The id of the model the session runs with; missing in records from before models could be chosen, which used the default. */
  model?: string;
  /** ISO time of the session's last question, for `SessionExpiry`; missing in records from before sessions expired. */
  lastUsedAt?: string;
};

export default CheckoutSessionRecordDto;
