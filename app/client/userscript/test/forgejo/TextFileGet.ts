import type TextFileGetInterface from "../../src/forgejo/TextFileGetInterface";

/**
 * Answers from a fixed URL → text map: `false` for a file that isn't text or is too large. Unknown URLs
 * reject like a 404. Records the URLs and limits it was asked for.
 */
export default class TextFileGet implements TextFileGetInterface {
  public readonly urls: string[] = [];
  public readonly limits: number[] = [];

  public constructor(private readonly _files: Record<string, string | false>) {}

  public async getTextFile(url: string, maxBytes: number): Promise<string | undefined> {
    this.urls.push(url);
    this.limits.push(maxBytes);
    const file = this._files[url];
    if (file === undefined) {
      throw new Error(`GET ${url} answered 404`);
    }
    return file === false ? undefined : file;
  }
}
