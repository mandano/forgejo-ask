import type SessionCleanerInterface from "../../src/sessions/SessionCleanerInterface";

/** Records the sessions it was asked to clean; optionally fails. */
export default class SessionCleaner implements SessionCleanerInterface {
  public readonly cleaned: string[] = [];

  public constructor(private readonly _failure?: Error) {}

  public async clean(sessionId: string): Promise<void> {
    this.cleaned.push(sessionId);
    if (this._failure !== undefined) {
      throw this._failure;
    }
  }
}
