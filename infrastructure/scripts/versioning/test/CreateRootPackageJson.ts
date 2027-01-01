import WriteFiles from "./WriteFiles";

/** Writes `<root>/package.json` listing the given workspace folders. */
export default class CreateRootPackageJson {
  private readonly _writeFiles = new WriteFiles();

  public run(root: string, workspaceDirectories: string[]): void {
    const content = JSON.stringify({ private: true, workspaces: workspaceDirectories });
    this._writeFiles.run(root, { "package.json": content });
  }
}
