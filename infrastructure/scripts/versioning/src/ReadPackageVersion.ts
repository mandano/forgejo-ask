import path from "node:path";
import type FileSystemInterface from "./FileSystemInterface";
import type Workspace from "./Workspace";

/** The `version` field of a workspace's package.json in the checkout, if it has one. */
export default class ReadPackageVersion {
  public constructor(
    private readonly _rootDir: string,
    private readonly _fileSystem: FileSystemInterface,
  ) {}

  public run(workspace: Workspace): string | undefined {
    const file = path.join(this._rootDir, workspace.directory, "package.json");
    const content = this._fileSystem.readText(file);
    const packageJson: unknown = JSON.parse(content);
    if (typeof packageJson !== "object" || packageJson === null || !("version" in packageJson)) {
      return undefined;
    }

    return typeof packageJson.version === "string" ? packageJson.version : undefined;
  }
}
