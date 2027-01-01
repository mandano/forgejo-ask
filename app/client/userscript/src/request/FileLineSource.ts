import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type LineSourceInterface from "../threads/LineSourceInterface";
import type FileContentLoader from "./FileContentLoader";

/**
 * Every line of the viewed file, numbered as the file view numbers them. A file view has only its own
 * file, and only on the `right` side. A file that isn't text or is too large to load can't be read, which
 * rejects: its threads stay where they are.
 */
export default class FileLineSource implements LineSourceInterface {
  public constructor(
    private readonly _loader: FileContentLoader,
    private readonly _path: string,
  ) {}

  public async lines(filePath: string, side: LineAnchorDto["side"]): Promise<Map<number, string> | undefined> {
    if (filePath !== this._path || side !== "right") {
      return undefined;
    }

    const text = await this._loader.load();
    if (text === undefined) {
      throw new Error(`${filePath} is not text or too large to read`);
    }

    return this.numbered(text);
  }

  /** A final line break ends the last line; it doesn't start another. A `\r` before a line break is dropped. */
  private numbered(text: string): Map<number, string> {
    const rows = text.split("\n");
    if (rows.length > 1 && rows[rows.length - 1] === "") {
      rows.pop();
    }

    const lines = new Map<number, string>();
    for (const [index, row] of rows.entries()) {
      const line = row.endsWith("\r") ? row.slice(0, -1) : row;
      lines.set(index + 1, line);
    }

    return lines;
  }
}
