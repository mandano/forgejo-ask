import type LoggerInterface from "../logging/LoggerInterface";
import type SessionExpiryInterface from "./SessionExpiryInterface";

/** One run of the session expiry sweep on a timer: a failure is logged, and the next run tries again. */
export default class SessionExpiryJob {
  public constructor(
    private readonly _expiry: SessionExpiryInterface,
    private readonly _logger: LoggerInterface,
  ) {}

  public async run(): Promise<void> {
    const deleted = await this.trySweep();
    if (deleted > 0) {
      this._logger.info(`deleted ${deleted} expired agent session(s)`, SessionExpiryJob.name);
    }
  }

  private async trySweep(): Promise<number> {
    try {
      return await this._expiry.sweep();
    } catch (error) {
      const name = error instanceof Error ? error.name : typeof error;
      this._logger.error(`agent session expiry failed with ${name}`, SessionExpiryJob.name);
      return 0;
    }
  }
}
