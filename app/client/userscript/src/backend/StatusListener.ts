import type TransportListenerInterface from "./TransportListenerInterface";

/** Keeps only the status of a response; the body is not needed. */
export default class StatusListener implements TransportListenerInterface {
  private _status = 0;

  public get succeeded(): boolean {
    return this._status >= 200 && this._status < 300;
  }

  public onStatus(status: number): void {
    this._status = status;
  }

  public onText(): void {
    // The body of a resolve response carries nothing the userscript needs.
  }
}
