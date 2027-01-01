import type ClockInterface from "../src/ClockInterface";

export default class Clock implements ClockInterface {
  public constructor(private _time: Date) {}

  public now(): Date {
    return this._time;
  }

  public advance(milliseconds: number): void {
    this._time = new Date(this._time.getTime() + milliseconds);
  }
}
