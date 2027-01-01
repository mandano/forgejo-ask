import type Workspace from "./Workspace";

/** The names of the libraries (`shared`) among the workspaces. Every other workspace is a deliverable. */
export default class ListLibraries {
  public constructor(private readonly _workspaces: Workspace[]) {}

  public run(): Set<string> {
    const libraries = new Set<string>();

    for (const workspace of this._workspaces) {
      if (workspace.isLibrary) {
        libraries.add(workspace.name);
      }
    }

    return libraries;
  }
}
