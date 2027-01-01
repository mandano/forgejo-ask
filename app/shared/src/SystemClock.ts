import type ClockInterface from "./ClockInterface";

export default class SystemClock implements ClockInterface {
  public now(): Date {
    return new Date();
  }
}
