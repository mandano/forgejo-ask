import type LeaveWarningInterface from "../../src/app/LeaveWarningInterface";

/** Records `begin` and `end` in order. */
export default class LeaveWarning implements LeaveWarningInterface {
  public readonly calls: string[] = [];

  public begin(): void {
    this.calls.push("begin");
  }

  public end(): void {
    this.calls.push("end");
  }
}
