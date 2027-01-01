import path from "node:path";
import type FileSystemInterface from "./FileSystemInterface";
import type Workspace from "./Workspace";

/**
 * Reads the `workspaces` of the root package.json, then the `name` and the dependency names of
 * each one. Glob entries (`packages/*`) are not supported: the root package.json lists every
 * workspace folder. A workspace at version `0.0.0` is a library. Whether others depend on it doesn't
 * tell: the extension bundles the userscript's code, and the userscript still has its own releases.
 */
export default class ListWorkspaces {
  private static readonly LIBRARY_VERSION = "0.0.0";
  private static readonly DEPENDENCY_FIELDS = ["dependencies", "devDependencies"];

  public constructor(
    private readonly _rootDir: string,
    private readonly _fileSystem: FileSystemInterface,
  ) {}

  public run(): Workspace[] {
    const rootPackage = this.readPackageJson(".");
    const directories = this.workspaceDirectories(rootPackage);
    const workspaces: Workspace[] = [];

    for (const directory of directories) {
      const workspacePackage = this.readPackageJson(directory);
      const name = this.packageName(workspacePackage, directory);
      const dependencies = this.dependencyNames(workspacePackage);
      const isLibrary = this.isLibrary(workspacePackage);
      workspaces.push({ directory, name, dependencies, isLibrary });
    }

    return workspaces;
  }

  private readPackageJson(directory: string): unknown {
    const file = path.join(this._rootDir, directory, "package.json");
    const content = this._fileSystem.readText(file);
    return JSON.parse(content);
  }

  private workspaceDirectories(rootPackage: unknown): string[] {
    if (typeof rootPackage !== "object" || rootPackage === null || !("workspaces" in rootPackage)) {
      return [];
    }

    if (!Array.isArray(rootPackage.workspaces)) {
      return [];
    }

    const directories: string[] = [];
    for (const entry of rootPackage.workspaces) {
      if (typeof entry === "string") {
        directories.push(entry);
      }
    }

    return directories;
  }

  private packageName(workspacePackage: unknown, directory: string): string {
    if (
      typeof workspacePackage === "object" &&
      workspacePackage !== null &&
      "name" in workspacePackage &&
      typeof workspacePackage.name === "string"
    ) {
      return workspacePackage.name;
    }

    throw new Error(`${directory}/package.json has no name`);
  }

  private isLibrary(workspacePackage: unknown): boolean {
    return (
      typeof workspacePackage === "object" &&
      workspacePackage !== null &&
      "version" in workspacePackage &&
      workspacePackage.version === ListWorkspaces.LIBRARY_VERSION
    );
  }

  private dependencyNames(workspacePackage: unknown): string[] {
    const names: string[] = [];
    if (typeof workspacePackage !== "object" || workspacePackage === null) {
      return names;
    }

    for (const field of ListWorkspaces.DEPENDENCY_FIELDS) {
      const value: unknown = Reflect.get(workspacePackage, field);
      if (typeof value === "object" && value !== null) {
        const keys = Object.keys(value);
        names.push(...keys);
      }
    }

    return names;
  }
}
