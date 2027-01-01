import type FindLockedPackage from "./FindLockedPackage";
import JsonObject from "./JsonObject";
import type LockedPackagesDto from "./LockedPackagesDto";

/**
 * The part of the repository's lockfile a deliverable needs at run time: the given packages and
 * everything they depend on, at the locked versions. That is the tree the tests ran with.
 */
export default class SelectRuntimePackages {
  private static readonly DEPENDENCY_FIELDS = ["dependencies", "optionalDependencies", "peerDependencies"];

  public constructor(
    private readonly _packages: LockedPackagesDto,
    private readonly _findLockedPackage: FindLockedPackage,
  ) {}

  /** `workspaceFolder` is where the imports of `names` are, such as `app/backend`. */
  public run(workspaceFolder: string, names: readonly string[]): LockedPackagesDto {
    const selected: LockedPackagesDto = {};
    const pending: string[] = [];
    for (const name of names) {
      const folder = this._findLockedPackage.run(workspaceFolder, name);
      if (folder === undefined) {
        throw new Error(`package-lock.json has no ${name}`);
      }

      pending.push(folder);
    }

    for (let folder = pending.pop(); folder !== undefined; folder = pending.pop()) {
      if (folder in selected) {
        continue;
      }

      const entry = this.entry(folder);
      selected[folder] = this.asRuntime(entry);
      const dependencies = this.dependencies(folder, entry);
      pending.push(...dependencies);
    }

    return selected;
  }

  /** A workspace's own `node_modules` has no place in the package, where everything lies at the top. */
  private entry(folder: string): Record<string, unknown> {
    const entry = this._packages[folder];
    if (entry === undefined || entry.link === true || !folder.startsWith("node_modules/")) {
      throw new Error(`${folder} can't go into the package: it isn't installed at the repository's root`);
    }

    return entry;
  }

  private dependencies(folder: string, entry: Record<string, unknown>): string[] {
    const folders: string[] = [];
    for (const field of SelectRuntimePackages.DEPENDENCY_FIELDS) {
      const dependencies = entry[field];
      const names = JsonObject.is(dependencies) ? Object.keys(dependencies) : [];
      for (const name of names) {
        const dependency = this._findLockedPackage.run(folder, name);
        if (dependency !== undefined) {
          folders.push(dependency);
        } else if (!this.isOptional(entry, field, name)) {
          throw new Error(`package-lock.json has no ${name}, which ${folder} needs`);
        }
      }
    }

    return folders;
  }

  private isOptional(entry: Record<string, unknown>, field: string, name: string): boolean {
    if (field === "optionalDependencies") {
      return true;
    }

    const optional = entry.optionalDependencies;
    if (JsonObject.is(optional) && name in optional) {
      return true;
    }

    const peers = entry.peerDependenciesMeta;
    const peer = JsonObject.is(peers) ? peers[name] : undefined;
    return field === "peerDependencies" && JsonObject.is(peer) && peer.optional === true;
  }

  /** `dev` and `devOptional` describe the repository, where a dev tool may use the same package. */
  private asRuntime(entry: Record<string, unknown>): Record<string, unknown> {
    const runtime = { ...entry };
    delete runtime.dev;
    delete runtime.devOptional;
    return entry.devOptional === true ? { ...runtime, optional: true } : runtime;
  }
}
