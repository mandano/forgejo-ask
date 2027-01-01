import type LockedPageInterface from "../../src/ui/LockedPageInterface";

/** Records what was asked of it. */
export default class LockedPage implements LockedPageInterface {
  public readonly calls: string[] = [];

  public show(): void {
    this.calls.push("show");
  }

  public remove(): void {
    this.calls.push("remove");
  }
}
