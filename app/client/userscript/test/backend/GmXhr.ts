import type { GmXhrDetails } from "../../src/gm/GmXhrApi";

/** Records the request; the test drives the callbacks by hand. */
export default class GmXhr {
  public details: GmXhrDetails | undefined;
  public aborted = false;

  public run(details: GmXhrDetails): { abort(): void } {
    this.details = details;
    return { abort: () => this.abort() };
  }

  public sent(): GmXhrDetails {
    if (this.details === undefined) {
      throw new Error("no request was sent");
    }
    return this.details;
  }

  private abort(): void {
    this.aborted = true;
  }
}
