import type TextFileGetInterface from "./TextFileGetInterface";

/**
 * Same-origin `fetch` of a raw file, so Forgejo's session cookie authenticates the request. Forgejo
 * serves text as `text/plain` (Markdown too), images as `image/*` and binaries as
 * `application/octet-stream`, with a `Content-Length`, so a file that can't be sent is refused before
 * its body is read. A missing length is checked once the body is read.
 */
export default class SameOriginTextFileGet implements TextFileGetInterface {
  public constructor(private readonly _fetch: typeof fetch) {}

  public async getTextFile(url: string, maxBytes: number): Promise<string | undefined> {
    const response = await this._fetch(url, { credentials: "same-origin" });
    if (!response.ok) {
      throw new Error(`GET ${url} answered ${response.status}`);
    }

    const type = response.headers.get("Content-Type") ?? "";
    const length = Number(response.headers.get("Content-Length") ?? "0");
    if (!type.startsWith("text/") || length > maxBytes) {
      await response.body?.cancel();
      return undefined;
    }

    const text = await response.text();
    return text.length > maxBytes ? undefined : text;
  }
}
