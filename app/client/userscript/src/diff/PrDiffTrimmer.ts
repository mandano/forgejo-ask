import type DiffFileDto from "./DiffFileDto";
import type TrimmedDiffDto from "./TrimmedDiffDto";

/**
 * For a question about the whole PR, which has no current file: sends the whole diff when it is
 * small enough, otherwise every file's diff that still fits, in diff order. A file too large to fit
 * is skipped, so smaller files after it still get in.
 */
export default class PrDiffTrimmer {
  private static readonly SEPARATOR = "\n";

  public constructor(private readonly _maxCharacters: number) {}

  public trim(fullDiff: string, files: DiffFileDto[]): TrimmedDiffDto {
    if (fullDiff.length <= this._maxCharacters) {
      return { diff: fullDiff, trimmed: false };
    }

    const kept: string[] = [];
    let length = 0;
    for (const file of files) {
      const added = kept.length === 0 ? file.text.length : file.text.length + PrDiffTrimmer.SEPARATOR.length;
      if (length + added <= this._maxCharacters) {
        kept.push(file.text);
        length += added;
      }
    }

    return { diff: kept.join(PrDiffTrimmer.SEPARATOR), trimmed: true };
  }
}
