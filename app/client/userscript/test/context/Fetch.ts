/** A `fetch` that records the URLs it was asked for and refuses every request. */
export default class Fetch {
  public readonly urls: string[] = [];

  public run(input: string | URL | Request): Promise<Response> {
    const url = input instanceof Request ? input.url : `${input}`;
    this.urls.push(url);
    return Promise.reject(new Error("no network in unit tests"));
  }
}
