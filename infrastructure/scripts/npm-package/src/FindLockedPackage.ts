import path from "node:path";
import type LockedPackagesDto from "./LockedPackagesDto";

/** Finds the package an import resolves to, as Node does: in the nearest `node_modules` on the way up. */
export default class FindLockedPackage {
  public constructor(private readonly _packages: LockedPackagesDto) {}

  /** Returns the package's folder in the lockfile. `fromFolder` is the importing package's folder. */
  public run(fromFolder: string, name: string): string | undefined {
    let folder = fromFolder;
    while (folder !== "." && folder !== "") {
      const nested = `${folder}/node_modules/${name}`;
      if (nested in this._packages) {
        return nested;
      }

      folder = path.posix.dirname(folder);
    }

    const top = `node_modules/${name}`;
    return top in this._packages ? top : undefined;
  }
}
