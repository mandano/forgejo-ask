export default interface SessionCleanerInterface {
  /**
   * Deletes everything the backend keeps for an agent session. Unknown sessions are fine, so the
   * browser can retry. Rejects when something could not be deleted; the record then stays for the retry.
   */
  clean(sessionId: string): Promise<void>;
}
