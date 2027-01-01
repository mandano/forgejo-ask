import type TimerInterface from "./TimerInterface";

/** Repeats a probe until it finds something or the attempts run out. */
export default class Poller {
  public constructor(
    private readonly _timer: TimerInterface,
    private readonly _intervalMilliseconds: number,
    private readonly _attempts: number,
  ) {}

  /** The probe's first result; `undefined` if every attempt came back empty. Waits between attempts. */
  public async until<T>(probe: () => T | undefined): Promise<T | undefined> {
    let found = probe();
    for (let attempt = 1; found === undefined && attempt < this._attempts; attempt++) {
      await this._timer.wait(this._intervalMilliseconds);
      found = probe();
    }

    return found;
  }
}
