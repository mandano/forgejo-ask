/** Agent session ids are UUIDs; they become file names, so nothing else is accepted. */
export default class SessionIdPolicy {
  private static readonly PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  public isValid(sessionId: string): boolean {
    return SessionIdPolicy.PATTERN.test(sessionId);
  }
}
