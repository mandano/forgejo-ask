/**
 * GET of a file with the reviewer's logged-in Forgejo session. Resolves with nothing when the file isn't
 * text or is larger than `maxBytes`, without reading it. Rejects when the status isn't 2xx.
 */
export default interface TextFileGetInterface {
  getTextFile(url: string, maxBytes: number): Promise<string | undefined>;
}
