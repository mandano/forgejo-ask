import type FindLatestReleaseCommits from "./FindLatestReleaseCommits";

/**
 * The diff starts at the newest release commits, so CI and the local hook never bump the same
 * change twice. Only before the first release commit exists does the push's `before` SHA apply. A
 * push that creates the branch reports an all-zero `before`, and a manual run may pass an empty
 * one; then only `after` itself (the diff to its first parent) counts.
 * Always returns at least one base; ListUnreleasedFiles combines several.
 */
export default class ChooseDiffBases {
  private static readonly ZERO_SHA = /^0*$/;

  public constructor(private readonly _findLatestReleaseCommits: FindLatestReleaseCommits) {}

  public run(before: string, after: string): string[] {
    const releaseCommits = this._findLatestReleaseCommits.run(after);
    if (releaseCommits.length > 0) {
      return releaseCommits;
    }

    if (ChooseDiffBases.ZERO_SHA.test(before)) {
      return [`${after}^`];
    }

    return [before];
  }
}
