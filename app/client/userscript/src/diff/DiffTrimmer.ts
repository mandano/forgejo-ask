import type DiffFileDto from "./DiffFileDto";
import type TrimmedDiffDto from "./TrimmedDiffDto";

/** Sends the whole diff when it is small enough, otherwise only the current file's diff. */
export default class DiffTrimmer {
  public constructor(private readonly _maxCharacters: number) {}

  public trim(fullDiff: string, file: DiffFileDto | undefined): TrimmedDiffDto {
    if (fullDiff.length <= this._maxCharacters || file === undefined) {
      return { diff: fullDiff, trimmed: false };
    }

    return { diff: file.text, trimmed: true };
  }
}
