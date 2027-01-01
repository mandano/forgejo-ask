/** The agent's saved conversations (Claude Code session transcripts), one per session. */
export default interface TranscriptStoreInterface {
  exists(sessionId: string): Promise<boolean>;
  /** Deletes the transcript and everything else Claude Code kept for the session; a missing one is fine. */
  remove(sessionId: string): Promise<void>;
}
