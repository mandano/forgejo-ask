import type HttpGetInterface from "../../src/forgejo/HttpGetInterface";

/** Answers from a fixed URL → body map; unknown URLs reject like a 404. */
export default class HttpGet implements HttpGetInterface {
  public readonly urls: string[] = [];

  public constructor(private readonly _bodies: Record<string, string>) {}

  public async getText(url: string): Promise<string> {
    this.urls.push(url);
    const body = this._bodies[url];
    if (body === undefined) {
      throw new Error(`GET ${url} answered 404`);
    }
    return body;
  }
}
