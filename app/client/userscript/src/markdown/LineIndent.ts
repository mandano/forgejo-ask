/** Measures and removes leading spaces. A tab counts as one column. */
export default class LineIndent {
  public static width(line: string): number {
    const match = /^[ \t]*/.exec(line);
    return match === null ? 0 : match[0].length;
  }

  /** Removes up to `count` leading whitespace characters, never more than the line has. */
  public static strip(line: string, count: number): string {
    const width = LineIndent.width(line);
    const removed = Math.min(width, count);
    return line.slice(removed);
  }
}
