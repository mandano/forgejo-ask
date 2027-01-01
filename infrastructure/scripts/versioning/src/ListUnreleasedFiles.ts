import type ListChangedFiles from "./ListChangedFiles";

/**
 * Files that differ between `after` and every one of the given bases. With one base this is the
 * plain diff. With several newest release commits (releases on separate lines of history, merged
 * later), a file that only the other line changed is identical to that line's release and drops
 * out, so only changes that no release contains remain.
 */
export default class ListUnreleasedFiles {
  public constructor(private readonly _listChangedFiles: ListChangedFiles) {}

  public run(bases: string[], after: string): string[] {
    let unreleased: string[] | undefined;

    for (const base of bases) {
      const changed = this._listChangedFiles.run(base, after);
      unreleased = unreleased === undefined ? changed : this.intersect(unreleased, changed);
    }

    return unreleased ?? [];
  }

  private intersect(files: string[], others: string[]): string[] {
    const otherFiles = new Set(others);
    return files.filter(function (file) {
      return otherFiles.has(file);
    });
  }
}
