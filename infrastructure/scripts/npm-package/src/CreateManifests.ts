import type LockedPackagesDto from "./LockedPackagesDto";
import type ManifestsDto from "./ManifestsDto";

/**
 * The published package's `package.json` and `npm-shrinkwrap.json`. The backend's own manifest can't
 * be published: it is private and depends on the shared workspace, which is bundled.
 */
export default class CreateManifests {
  public static readonly NAME = "forgejo-ask";

  /** `names` are the packages the bundles import, `packages` the locked tree below them. */
  public run(version: string, engines: Record<string, unknown>, names: readonly string[], packages: LockedPackagesDto): ManifestsDto {
    const dependencies: Record<string, string> = {};
    for (const name of names) {
      dependencies[name] = this.lockedVersion(name, packages);
    }

    const common = { name: CreateManifests.NAME, version, license: "GPL-3.0-or-later" };
    const packageJson = {
      ...common,
      description: "The local backend of Forgejo Ask: private questions about code on a Forgejo page",
      type: "module",
      // npm leaves the shrinkwrap out without a warning unless it is listed.
      files: ["app/backend/dist/", "app/backend/service/", "LICENSE-EXCEPTION.md", "npm-shrinkwrap.json"],
      engines,
      dependencies,
    };
    const root = { ...common, engines, dependencies };
    const shrinkwrap = { name: CreateManifests.NAME, version, lockfileVersion: 3, requires: true, packages: { "": root, ...packages } };
    return { packageJson, shrinkwrap };
  }

  private lockedVersion(name: string, packages: LockedPackagesDto): string {
    const version = packages[`node_modules/${name}`]?.version;
    if (typeof version !== "string") {
      throw new Error(`package-lock.json has no version for ${name}`);
    }

    return version;
  }
}
