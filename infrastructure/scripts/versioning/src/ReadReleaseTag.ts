import type ListLibraries from "./ListLibraries";
import type ReadPackageVersion from "./ReadPackageVersion";
import type Workspace from "./Workspace";

/**
 * The git tag `npx changeset git-tag` creates for a workspace's current version:
 * `<name>@<version>`, such as `backend@0.2.1`: the deliverables have unscoped package names, so
 * their tags carry no `@forgejo-ask/` prefix. Libraries get none: they are in the changesets
 * `ignore` list. Private workspaces do get one
 * (`privatePackages.tag: true`), because every workspace here is private.
 */
export default class ReadReleaseTag {
  public constructor(
    private readonly _readPackageVersion: ReadPackageVersion,
    private readonly _listLibraries: ListLibraries,
  ) {}

  public run(workspace: Workspace): string | undefined {
    const libraries = this._listLibraries.run();
    if (libraries.has(workspace.name)) {
      return undefined;
    }

    const version = this._readPackageVersion.run(workspace);
    return version === undefined ? undefined : `${workspace.name}@${version}`;
  }
}
