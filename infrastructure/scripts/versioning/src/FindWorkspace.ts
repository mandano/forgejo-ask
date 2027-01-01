import type Workspace from "./Workspace";

/**
 * The workspace a command-line argument names: its package name (`userscript`), its
 * directory (`app/client/userscript`) or its folder name (`userscript`). Throws when none matches.
 */
export default class FindWorkspace {
  public constructor(private readonly _workspaces: Workspace[]) {}

  public run(argument: string): Workspace {
    for (const workspace of this._workspaces) {
      if (this.matches(workspace, argument)) {
        return workspace;
      }
    }

    const nameList = this._workspaces.map(function (workspace) {
      return workspace.name;
    });
    const names = nameList.join(", ");
    throw new Error(`No workspace "${argument}"; the workspaces are ${names}`);
  }

  private matches(workspace: Workspace, argument: string): boolean {
    const segments = workspace.directory.split("/");
    const folder = segments[segments.length - 1];
    return workspace.name === argument || workspace.directory === argument || folder === argument;
  }
}
