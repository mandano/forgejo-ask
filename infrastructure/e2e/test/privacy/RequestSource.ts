import type RequestSourceInterface from "../../src/privacy/RequestSourceInterface";

type RequestListener = (request: { method(): string; url(): string }) => void;

/** Stands in for a Playwright page: `send` fires its request listeners. */
export default class RequestSource implements RequestSourceInterface {
  private readonly _listeners: RequestListener[] = [];

  public on(_event: "request", listener: RequestListener): void {
    this._listeners.push(listener);
  }

  public send(method: string, url: string): void {
    const request = {
      method: function (): string {
        return method;
      },
      url: function (): string {
        return url;
      },
    };
    for (const listener of this._listeners) {
      listener(request);
    }
  }
}
