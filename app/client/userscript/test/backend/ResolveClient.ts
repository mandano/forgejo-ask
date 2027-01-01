import type ResolveClientInterface from "../../src/backend/ResolveClientInterface";

/** Answers every resolve with a fixed outcome and records the session ids. */
export default class ResolveClient implements ResolveClientInterface {
  public readonly sessionIds: string[] = [];

  public constructor(private readonly _deleted: boolean) {}

  public async resolve(sessionId: string): Promise<boolean> {
    this.sessionIds.push(sessionId);
    return this._deleted;
  }
}
