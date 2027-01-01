import type LeaveEventInterface from "../../src/ui/LeaveEventInterface";

/** A `beforeunload` event that remembers whether leaving was asked to be confirmed. */
export default class LeaveEvent implements LeaveEventInterface {
  public returnValue: unknown = undefined;
  public defaultPrevented = false;

  public preventDefault(): void {
    this.defaultPrevented = true;
  }
}
