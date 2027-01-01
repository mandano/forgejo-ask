import { setTimeout as sleep } from "node:timers/promises";

/** Repeats a check until it returns true, or throws after the last attempt. */
export default class Poll {
  public constructor(
    private readonly _attempts: number,
    private readonly _intervalMs: number,
  ) {}

  public async until(description: string, check: () => Promise<boolean>): Promise<void> {
    for (let attempt = 1; attempt <= this._attempts; attempt++) {
      const done = await check();
      if (done) {
        return;
      }

      await sleep(this._intervalMs);
    }

    throw new Error(`Gave up waiting for ${description} after ${this._attempts} attempts`);
  }
}
