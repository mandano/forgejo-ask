/**
 * The files git tracks in a working copy, as `/`-separated paths relative to its top folder, and
 * the folders that hold them. Nothing below `.git` is ever tracked.
 */
export default class TrackedFiles {
  private readonly _files = new Set<string>();
  private readonly _folders = new Set<string>([""]);

  public constructor(paths: readonly string[]) {
    for (const path of paths) {
      this._files.add(path);
      this.addFolders(path);
    }
  }

  public hasFile(path: string): boolean {
    return this._files.has(path);
  }

  /** Whether the folder holds a tracked file; `""` is the top folder. */
  public hasFolder(path: string): boolean {
    return this._folders.has(path);
  }

  private addFolders(path: string): void {
    const segments = path.split("/");
    for (let count = 1; count < segments.length; count++) {
      const folder = segments.slice(0, count).join("/");
      this._folders.add(folder);
    }
  }
}
