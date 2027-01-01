import type LineContentDto from "./LineContentDto";

/**
 * Finds a thread's line again in one side of a file. The line stays where it is while it still
 * says the same. Otherwise every line with the same text is a candidate; the one with the most
 * matching context lines wins, and the nearest to the old number breaks a tie. Several candidates
 * without any matching context are ambiguous, so the line counts as not found. Leading and
 * trailing whitespace is ignored, so re-indented lines are still found.
 */
export default class LineRelocator {
  public locate(lines: Map<number, string>, content: LineContentDto, number: number): number | undefined {
    if (this.same(lines.get(number), content.text)) {
      return number;
    }

    let best: number | undefined;
    let bestScore = -1;
    let candidates = 0;
    for (const [candidate, text] of lines) {
      if (!this.same(text, content.text)) {
        continue;
      }

      candidates++;
      const score = this.score(lines, content, candidate);
      if (best === undefined || score > bestScore || (score === bestScore && this.nearer(candidate, best, number))) {
        best = candidate;
        bestScore = score;
      }
    }

    return candidates === 1 || bestScore > 0 ? best : undefined;
  }

  private score(lines: Map<number, string>, content: LineContentDto, candidate: number): number {
    let score = 0;
    for (const [index, text] of content.before.entries()) {
      if (this.same(lines.get(candidate - 1 - index), text)) {
        score++;
      }
    }

    for (const [index, text] of content.after.entries()) {
      if (this.same(lines.get(candidate + 1 + index), text)) {
        score++;
      }
    }

    return score;
  }

  private nearer(candidate: number, best: number, number: number): boolean {
    return Math.abs(candidate - number) < Math.abs(best - number);
  }

  private same(text: string | undefined, expected: string): boolean {
    return text !== undefined && text.trim() === expected.trim();
  }
}
