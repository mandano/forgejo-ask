import type LineContentDto from "./LineContentDto";

/** Reads a line and up to three lines around it from one side of a file; nothing for a line the diff doesn't show. */
export default class LineContentReader {
  public static readonly CONTEXT_LINES = 3;

  public read(lines: Map<number, string>, number: number): LineContentDto | undefined {
    const text = lines.get(number);
    if (text === undefined) {
      return undefined;
    }

    const before = this.walk(lines, number, -1);
    const after = this.walk(lines, number, 1);
    return { text, before, after };
  }

  /** Stops at the first line the diff doesn't show, so context never jumps across a gap. */
  private walk(lines: Map<number, string>, number: number, step: number): string[] {
    const found: string[] = [];
    for (let distance = 1; distance <= LineContentReader.CONTEXT_LINES; distance++) {
      const text = lines.get(number + step * distance);
      if (text === undefined) {
        break;
      }
      found.push(text);
    }

    return found;
  }
}
