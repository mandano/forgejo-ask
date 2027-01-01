import type InlineMatchDto from "./InlineMatchDto";
import type InlineMatcherInterface from "./InlineMatcherInterface";
import type InlineParserInterface from "./InlineParserInterface";

/**
 * Text between a pair of delimiters: `**strong**`, `*emphasis*`. It works on runs of the
 * delimiter character: a run opens or closes when it is exactly as long as the delimiter, or
 * three or more long (`***both***`). Delimiters touching a word on the outside don't count when
 * `wordBoundary` is set, so `snake_case_name` stays as it is.
 */
export default class DelimiterMatcher implements InlineMatcherInterface {
  private static readonly WORD = /[\p{L}\p{N}]/u;

  public constructor(
    private readonly _delimiter: string,
    private readonly _kind: "strong" | "emphasis",
    private readonly _wordBoundary: boolean,
  ) {}

  public match(text: string, index: number, parser: InlineParserInterface): InlineMatchDto | undefined {
    if (!this.opens(text, index)) {
      return undefined;
    }

    const contentStart = index + this._delimiter.length;
    const closing = this.findClosing(text, contentStart);
    if (closing === undefined) {
      return undefined;
    }

    const content = text.slice(contentStart, closing);
    const children = parser.parse(content);
    return { node: { kind: this._kind, children }, next: closing + this._delimiter.length };
  }

  private opens(text: string, index: number): boolean {
    const before = text.charAt(index - 1);
    if (!text.startsWith(this._delimiter, index) || before === this.marker()) {
      return false;
    }

    const run = this.runLength(text, index);
    const after = text.charAt(index + run);
    return this.fits(run) && after.trim() !== "" && !this.touchesWord(before);
  }

  /** Where the closing delimiter starts: at the end of the first run after the content that can close. */
  private findClosing(text: string, contentStart: number): number | undefined {
    const marker = this.marker();
    const leading = text.charAt(contentStart) === marker ? this.runLength(text, contentStart) : 0;
    let index = text.indexOf(marker, contentStart + leading);
    while (index !== -1) {
      const run = this.runLength(text, index);
      if (this.closesAt(text, index, run)) {
        return index + run - this._delimiter.length;
      }
      index = text.indexOf(marker, index + run);
    }

    return undefined;
  }

  private closesAt(text: string, index: number, run: number): boolean {
    const before = text.charAt(index - 1);
    const after = text.charAt(index + run);
    return this.fits(run) && before.trim() !== "" && !this.touchesWord(after);
  }

  private fits(run: number): boolean {
    return run === this._delimiter.length || run >= 3;
  }

  private touchesWord(character: string): boolean {
    return this._wordBoundary && DelimiterMatcher.WORD.test(character);
  }

  private runLength(text: string, index: number): number {
    const marker = this.marker();
    let end = index;
    while (text.charAt(end) === marker) {
      end += 1;
    }

    return end - index;
  }

  private marker(): string {
    return this._delimiter.charAt(0);
  }
}
