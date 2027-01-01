import type SessionExpiryInterface from "../../src/sessions/SessionExpiryInterface";

/** Counts its sweeps; answers a fixed number of deleted sessions or fails. */
export default class SessionExpiry implements SessionExpiryInterface {
  public sweeps = 0;

  public constructor(
    private readonly _deleted = 0,
    private readonly _failure?: Error,
  ) {}

  public async sweep(): Promise<number> {
    this.sweeps++;
    if (this._failure !== undefined) {
      throw this._failure;
    }

    return this._deleted;
  }
}
