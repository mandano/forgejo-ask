import path from "node:path";
import type Workspace from "../src/Workspace";
import WriteFiles from "./WriteFiles";

/**
 * Writes a package below `root`: `<directory>/package.json` with the given name, version `0.1.0`
 * (or the given one) and each dependency at `*`, plus files given relative to the package folder.
 */
export default class CreateWorkspaceFiles {
  private readonly _writeFiles = new WriteFiles();

  public run(
    root: string,
    workspace: Workspace,
    files: Record<string, string> = {},
    version = "0.1.0",
  ): Workspace {
    const dependencies = Object.fromEntries(workspace.dependencies.map(CreateWorkspaceFiles.anyVersion));
    const packageJson = JSON.stringify({ name: workspace.name, version, private: true, dependencies });
    const manifest = path.posix.join(workspace.directory, "package.json");
    this._writeFiles.run(root, { [manifest]: packageJson });

    for (const [file, content] of Object.entries(files)) {
      const repositoryFile = path.posix.join(workspace.directory, file);
      this._writeFiles.run(root, { [repositoryFile]: content });
    }

    return workspace;
  }

  private static anyVersion(name: string): [string, string] {
    return [name, "*"];
  }
}
