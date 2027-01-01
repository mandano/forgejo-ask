import type TrackedFileLister from "./TrackedFileLister";
import type TrackedFiles from "./TrackedFiles";

/**
 * The tracked files of one run's folder, listed on the first tool call and kept for the rest of
 * the run, so a file added between two questions is seen by the next one.
 */
export default class LazyTrackedFiles {
  private _files: Promise<TrackedFiles> | undefined;

  public constructor(
    private readonly _lister: TrackedFileLister,
    private readonly _folder: string,
  ) {}

  public async get(): Promise<TrackedFiles> {
    this._files ??= this._lister.list(this._folder);
    const files = await this._files;
    return files;
  }
}
