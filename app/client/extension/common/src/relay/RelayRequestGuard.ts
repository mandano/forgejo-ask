import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import type BackendUrlPolicy from "./BackendUrlPolicy";

/**
 * Narrows a message from a page to a request the background may send. Without the check on URL and
 * method, the relay would be an open proxy to every service on this machine.
 */
export default class RelayRequestGuard {
  private static readonly METHODS: readonly TransportRequestDto["method"][] = ["GET", "POST", "DELETE"];

  public constructor(private readonly _urls: BackendUrlPolicy) {}

  public async check(value: unknown): Promise<TransportRequestDto | undefined> {
    if (typeof value !== "object" || value === null || !("method" in value) || !("url" in value) || !("headers" in value)) {
      return undefined;
    }

    const method = RelayRequestGuard.METHODS.find((name) => name === value.method);
    const headers = this.headers(value.headers);
    const body = "body" in value ? value.body : undefined;
    if (method === undefined || headers === undefined || (body !== undefined && typeof body !== "string")) {
      return undefined;
    }

    const url = value.url;
    if (typeof url !== "string") {
      return undefined;
    }

    const isAllowed = await this._urls.isAllowed(url);
    return isAllowed ? { method, url, headers, body } : undefined;
  }

  private headers(value: unknown): Record<string, string> | undefined {
    if (typeof value !== "object" || value === null) {
      return undefined;
    }

    const headers: Record<string, string> = {};
    for (const [name, text] of Object.entries(value)) {
      if (typeof text !== "string") {
        return undefined;
      }
      headers[name] = text;
    }

    return headers;
  }
}
