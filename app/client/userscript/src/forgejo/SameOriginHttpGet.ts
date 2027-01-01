import type HttpGetInterface from "./HttpGetInterface";

/** Same-origin `fetch`, so Forgejo's session cookie authenticates the request. */
export default class SameOriginHttpGet implements HttpGetInterface {
  public constructor(private readonly _fetch: typeof fetch) {}

  public async getText(url: string): Promise<string> {
    const response = await this._fetch(url, { credentials: "same-origin" });
    if (!response.ok) {
      throw new Error(`GET ${url} answered ${response.status}`);
    }

    return response.text();
  }
}
