type LockfileVersions = {
  root?: string;
  backend?: string;
  dependency?: string;
  nestedDependency?: string;
};

// Builds the text of a package-lock.json with one workspace, one dependency and one dependency
// nested under the workspace, each at the given version.
export default class CreateLockfile {
  public run(versions: LockfileVersions = {}): string {
    const lockfile = {
      name: "forgejo-ask",
      version: versions.root ?? "0.1.0",
      lockfileVersion: 3,
      requires: true,
      packages: {
        "": {
          name: "forgejo-ask",
          version: versions.root ?? "0.1.0",
          workspaces: ["app/backend"],
        },
        "app/backend": {
          version: versions.backend ?? "0.3.0",
          dependencies: { "left-pad": "^1.0.0" },
        },
        "node_modules/backend": {
          resolved: "app/backend",
          link: true,
        },
        "node_modules/left-pad": {
          version: versions.dependency ?? "1.3.0",
          resolved: "https://registry.npmjs.org/left-pad/-/left-pad-1.3.0.tgz",
        },
        "app/backend/node_modules/right-pad": {
          version: versions.nestedDependency ?? "1.0.1",
          resolved: "https://registry.npmjs.org/right-pad/-/right-pad-1.0.1.tgz",
        },
      },
    };

    return JSON.stringify(lockfile, undefined, 2);
  }
}
