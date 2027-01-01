import type SessionTargetDto from "./SessionTargetDto";

/**
 * A `working-copy` session: the real path of the reviewer's local folder the agent reads, which
 * follow-ups need. The folder belongs to the reviewer: resolving deletes this record, never the folder.
 */
type WorkingCopySessionRecordDto = {
  sessionId: string;
  mode: "working-copy";
  /** The repository's key (`ForgejoInstances.keyOf`). */
  repo: string;
  /** What the session is about. Records from before commit and file questions have only a PR number in `pr` instead, and are read as PR records. */
  target: SessionTargetDto;
  folder: string;
  /** The id of the model the session runs with; missing in records from before models could be chosen, which used the default. */
  model?: string;
  /** ISO time of the session's last question, for `SessionExpiry`; missing in records from before sessions expired. */
  lastUsedAt?: string;
};

export default WorkingCopySessionRecordDto;
