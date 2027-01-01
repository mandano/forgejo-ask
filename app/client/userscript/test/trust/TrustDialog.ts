import type TrustDialogInterface from "../../src/ui/TrustDialogInterface";

/** Counts how often it was opened. */
export default class TrustDialog implements TrustDialogInterface {
  public opened = 0;

  public open(): void {
    this.opened += 1;
  }
}
