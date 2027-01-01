import path from "node:path";

/**
 * Applies `changedFilePatterns` the way changesets does (`globMatchSome` in `@changesets/git`): a
 * path in a workspace counts when a plain pattern matches it and no `!` pattern after that one
 * matches it. Uses Node's `path.matchesGlob` instead of changesets' picomatch, which agree on the
 * simple patterns the config uses.
 */
export default class MatchChangedFilePatterns {
  private static readonly NEGATION = "!";

  public constructor(private readonly _patterns: string[]) {}

  public run(pathInWorkspace: string): boolean {
    let passed = false;
    for (const pattern of this._patterns) {
      const negated = pattern.startsWith(MatchChangedFilePatterns.NEGATION);
      const glob = negated ? pattern.slice(MatchChangedFilePatterns.NEGATION.length) : pattern;
      const matches = path.posix.matchesGlob(pathInWorkspace, glob);
      if (!passed && !negated && matches) {
        passed = true;
      } else if (passed && negated && matches) {
        passed = false;
      }
    }

    return passed;
  }
}
