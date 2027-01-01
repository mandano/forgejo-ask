import type TimerInterface from "../../src/timing/TimerInterface";

/** Resolves every wait at once and records it; `onWait` runs before each wait resolves. */
export default class Timer implements TimerInterface {
  public readonly waits: number[] = [];

  public constructor(private readonly _onWait: () => void = Timer.nothing) {}

  public async wait(milliseconds: number): Promise<void> {
    this.waits.push(milliseconds);
    this._onWait();
  }

  private static nothing(this: void): void {}
}
