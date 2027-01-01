import type LeaveEventInterface from "../../src/ui/LeaveEventInterface";
import type LeaveTargetInterface from "../../src/ui/LeaveTargetInterface";

/** A `window` that keeps its `beforeunload` listeners and can fire them. */
export default class LeaveTarget implements LeaveTargetInterface {
  public readonly listeners: ((event: LeaveEventInterface) => void)[] = [];

  public addEventListener(_type: "beforeunload", listener: (event: LeaveEventInterface) => void): void {
    this.listeners.push(listener);
  }

  public removeEventListener(_type: "beforeunload", listener: (event: LeaveEventInterface) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index !== -1) {
      this.listeners.splice(index, 1);
    }
  }

  public fire(event: LeaveEventInterface): void {
    for (const listener of [...this.listeners]) {
      listener(event);
    }
  }
}
