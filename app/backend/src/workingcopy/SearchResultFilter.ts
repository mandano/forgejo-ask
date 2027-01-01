import type GrepContentFilter from "./GrepContentFilter";
import type TrackedPathCheck from "./TrackedPathCheck";

/**
 * Removes untracked and ignored files from Glob and Grep results: from the file list, and from
 * Grep's text output. Totals that could hint at what was removed are dropped. A result of an
 * unexpected shape becomes an empty one, so nothing slips through unfiltered.
 */
export default class SearchResultFilter {
  public static readonly EMPTY_GLOB = { durationMs: 0, numFiles: 0, filenames: [], truncated: false };
  public static readonly EMPTY_GREP = { mode: "files_with_matches", numFiles: 0, filenames: [] };
  private static readonly TOTALS = ["totalMatches", "countIsComplete", "numMatches", "totalFiles", "totalLines"];

  public constructor(
    private readonly _check: TrackedPathCheck,
    private readonly _content: GrepContentFilter,
  ) {}

  public async glob(output: unknown): Promise<unknown> {
    if (typeof output !== "object" || output === null) {
      return SearchResultFilter.EMPTY_GLOB;
    }

    const filenames = await this.filenames(output);
    if (filenames === undefined) {
      return SearchResultFilter.EMPTY_GLOB;
    }

    const result = this.withoutTotals(output);
    result.filenames = filenames;
    result.numFiles = filenames.length;
    return result;
  }

  public async grep(output: unknown): Promise<unknown> {
    if (typeof output !== "object" || output === null) {
      return SearchResultFilter.EMPTY_GREP;
    }

    const filenames = await this.filenames(output);
    const content: unknown = Reflect.get(output, "content");
    if (filenames === undefined || (content !== undefined && typeof content !== "string")) {
      return SearchResultFilter.EMPTY_GREP;
    }

    const result = this.withoutTotals(output);
    result.filenames = filenames;
    result.numFiles = filenames.length;
    if (typeof content === "string") {
      const lines = await this._content.filter(content);
      result.content = lines.join("\n");
      result.numLines = lines.length;
    }

    return result;
  }

  /** The tracked files of the result's list; `undefined` when there is no list of strings. */
  private async filenames(output: object): Promise<string[] | undefined> {
    const value: unknown = Reflect.get(output, "filenames");
    if (!Array.isArray(value)) {
      return undefined;
    }

    const kept: string[] = [];
    for (const entry of value) {
      if (typeof entry !== "string") {
        return undefined;
      }

      if (await this._check.isFile(entry)) {
        kept.push(entry);
      }
    }

    return kept;
  }

  private withoutTotals(output: object): Record<string, unknown> {
    const result: Record<string, unknown> = { ...output };
    for (const name of SearchResultFilter.TOTALS) {
      Reflect.deleteProperty(result, name);
    }

    return result;
  }
}
