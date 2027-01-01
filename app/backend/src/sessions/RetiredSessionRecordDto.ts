import type SessionTargetDto from "./SessionTargetDto";

/**
 * A record left by the removed `working-copy` mode. It is only read so that resolving the thread
 * or `SessionExpiry` can still delete it with its transcript; no question is answered in it.
 */
type RetiredSessionRecordDto = {
  sessionId: string;
  mode: "working-copy";
  /** The repository's key (`ForgejoInstances.keyOf`). */
  repo: string;
  target: SessionTargetDto;
  model?: string;
  /** ISO time of the session's last question, for `SessionExpiry`. */
  lastUsedAt?: string;
};

export default RetiredSessionRecordDto;
