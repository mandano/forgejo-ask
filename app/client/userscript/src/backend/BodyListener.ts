import type BackendOutage from "./BackendOutage";
import type TransportListenerInterface from "./TransportListenerInterface";

/** Collects the status and the whole body of a short response. */
export default class BodyListener implements TransportListenerInterface {
  private _status = 0;
  private _body = "";

  public get succeeded(): boolean {
    return this._status >= 200 && this._status < 300;
  }

  /** Why the response can't be used; undefined for a 2xx status. */
  public get outage(): BackendOutage | undefined {
    if (this.succeeded) {
      return undefined;
    }

    return this._status === 401 ? "secret-rejected" : "error";
  }

  public get body(): string {
    return this._body;
  }

  public onStatus(status: number): void {
    this._status = status;
  }

  public onText(text: string): void {
    this._body += text;
  }
}
