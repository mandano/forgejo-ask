/** Tells whether a URL answers with a success status yet. */
export default class HttpProbe {
  public constructor(private readonly _fetch: typeof fetch) {}

  public async isUp(url: string): Promise<boolean> {
    return this.tryFetch(url);
  }

  private async tryFetch(url: string): Promise<boolean> {
    try {
      const response = await this._fetch(url);
      return response.ok;
    } catch {
      return false;
    }
  }
}
