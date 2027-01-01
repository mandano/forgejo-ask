/** Checks the base URL of a model entry: `http(s)`, and no credentials or query, since keys never go in the list. */
export default class ModelBaseUrlPolicy {
  /** Returns the URL without a trailing slash, or throws naming `where` but not the URL, which may hold a key. */
  public check(raw: string, where: string): string {
    const url = URL.parse(raw);
    if (url === null || (url.protocol !== "http:" && url.protocol !== "https:")) {
      throw new Error(`${where}: baseUrl must be an http(s) URL`);
    }

    if (url.username !== "" || url.password !== "" || url.search !== "" || url.hash !== "") {
      throw new Error(`${where}: baseUrl must not contain credentials, a query or a fragment; name the key's variable in keyEnv`);
    }

    return url.href.replace(/\/+$/, "");
  }
}
