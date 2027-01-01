/**
 * `fetch` for the background. The host permissions let it reach more than a page can, so it follows no
 * redirect, which could lead away from the checked URL, and sends no cookies.
 */
export default class RelayFetch {
  /** `fetch` has to be bound to its global. */
  public constructor(private readonly _fetch: typeof fetch) {}

  public run(url: string | URL | Request, init?: RequestInit): Promise<Response> {
    return this._fetch(url, { ...init, redirect: "error", credentials: "omit" });
  }
}
