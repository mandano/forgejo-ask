import JsonObject from "./JsonObject";
import type LockedPackagesDto from "./LockedPackagesDto";

/** The packages of a `package-lock.json`, from its text. */
export default class ReadLockedPackages {
  public run(text: string): LockedPackagesDto {
    const lockfile = JsonObject.parse(text, "package-lock.json");
    if (!JsonObject.is(lockfile.packages)) {
      throw new Error("package-lock.json has no `packages`");
    }

    const packages: LockedPackagesDto = {};
    for (const [folder, entry] of Object.entries(lockfile.packages)) {
      if (!JsonObject.is(entry)) {
        throw new Error(`package-lock.json has a broken entry: ${folder}`);
      }

      packages[folder] = entry;
    }

    return packages;
  }
}
