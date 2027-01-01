import type TimerInterface from "./TimerInterface";

type SetTimeout = (callback: () => void, milliseconds: number) => unknown;

/** `TimerInterface` over the page's `setTimeout`. */
export default class WindowTimer implements TimerInterface {
  public constructor(private readonly _setTimeout: SetTimeout) {}

  public wait(milliseconds: number): Promise<void> {
    return new Promise<void>((resolve) => this.schedule(resolve, milliseconds));
  }

  private schedule(callback: () => void, milliseconds: number): void {
    this._setTimeout(callback, milliseconds);
  }
}
