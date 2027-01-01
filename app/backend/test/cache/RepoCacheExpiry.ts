import type RepoCacheExpiryInterface from "../../src/cache/RepoCacheExpiryInterface";

/** Counts its sweeps; answers a fixed number of deleted clones or fails. */
export default class RepoCacheExpiry implements RepoCacheExpiryInterface {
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
