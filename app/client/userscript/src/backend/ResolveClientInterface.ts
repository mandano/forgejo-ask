export default interface ResolveClientInterface {
  /** Asks the backend to delete a session's data. Resolves `true` once the backend confirmed it. */
  resolve(sessionId: string): Promise<boolean>;
}
