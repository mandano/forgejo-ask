import path from "node:path";
import type FindOwningWorkspace from "./FindOwningWorkspace";
import type IsVersionRelevantFile from "./IsVersionRelevantFile";

/**
 * The names of the workspaces that own at least one version-relevant file among the given
 * repository-relative files. Files outside every workspace are left out.
 */
export default class ListChangedWorkspaces {
  public constructor(
    private readonly _findOwningWorkspace: FindOwningWorkspace,
    private readonly _isVersionRelevantFile: IsVersionRelevantFile,
  ) {}

  public run(files: string[]): Set<string> {
    const names = new Set<string>();

    for (const file of files) {
      const workspace = this._findOwningWorkspace.run(file);
      if (workspace === undefined) {
        continue;
      }

      const pathInWorkspace = path.posix.relative(workspace.directory, file);
      if (this._isVersionRelevantFile.run(pathInWorkspace)) {
        names.add(workspace.name);
      }
    }

    return names;
  }
}
