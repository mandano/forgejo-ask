import type LoggerInterface from "../logging/LoggerInterface";
import type RepoCacheExpiryInterface from "./RepoCacheExpiryInterface";

/** One run of the expiry sweep on a timer: a failure is logged, and the next run tries again. */
export default class RepoCacheExpiryJob {
  public constructor(
    private readonly _expiry: RepoCacheExpiryInterface,
    private readonly _logger: LoggerInterface,
  ) {}

  public async run(): Promise<void> {
    const deleted = await this.trySweep();
    if (deleted > 0) {
      this._logger.info(`deleted ${deleted} expired repository cache(s)`, RepoCacheExpiryJob.name);
    }
  }

  private async trySweep(): Promise<number> {
    try {
      return await this._expiry.sweep();
    } catch (error) {
      const name = error instanceof Error ? error.name : typeof error;
      this._logger.error(`repository cache expiry failed with ${name}`, RepoCacheExpiryJob.name);
      return 0;
    }
  }
}
