import path from "node:path";
import type FileSystemInterface from "./FileSystemInterface";
import type Workspace from "./Workspace";

/**
 * Walks up from a repository-relative file to the nearest package.json. The file belongs to a
 * workspace only if that package.json is a workspace's own, so a file in a nested package that is
 * not a workspace belongs to none, and neither do files outside every package (the root,
 * `.forgejo/`, `infrastructure/`, …). The file itself doesn't have to exist (a deleted file from a diff).
 */
export default class FindOwningWorkspace {
  public constructor(
    private readonly _rootDir: string,
    private readonly _workspaces: Workspace[],
    private readonly _fileSystem: FileSystemInterface,
  ) {}

  public run(file: string): Workspace | undefined {
    const packageDirectory = this.nearestPackageDirectory(file);
    if (packageDirectory === undefined) {
      return undefined;
    }

    return this.workspaceAt(packageDirectory);
  }

  private nearestPackageDirectory(file: string): string | undefined {
    let directory = path.posix.dirname(file);

    while (directory !== "." && directory !== ".." && directory !== "/") {
      const manifest = path.join(this._rootDir, directory, "package.json");
      if (this._fileSystem.exists(manifest)) {
        return directory;
      }

      directory = path.posix.dirname(directory);
    }

    return undefined;
  }

  private workspaceAt(directory: string): Workspace | undefined {
    for (const workspace of this._workspaces) {
      if (workspace.directory === directory) {
        return workspace;
      }
    }

    return undefined;
  }
}
