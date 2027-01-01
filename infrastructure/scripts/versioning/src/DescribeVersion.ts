import type GitCommandInterface from "./GitCommandInterface";
import type ListBumpedDeliverables from "./ListBumpedDeliverables";
import type ListChangedWorkspaces from "./ListChangedWorkspaces";
import type ListUncommittedFiles from "./ListUncommittedFiles";
import type ReadPackageVersion from "./ReadPackageVersion";
import type ReadReleaseTag from "./ReadReleaseTag";
import SemVer from "./SemVer";
import type VersionDescriptionDto from "./VersionDescriptionDto";
import type Workspace from "./Workspace";

/**
 * The version of a deliverable built from the current checkout, based on the `x.y.z` in its
 * package.json:
 * - `x.y.z` when `HEAD` carries its tag `<name>@x.y.z`
 * - `x.y.z.N` when `HEAD` is `N` commits past that tag, which sorts after `x.y.z` and before
 *   `x.y.(z+1)`
 * - `x.y.z.N` with `N` counting every commit when the tag doesn't exist (yet)
 * The label adds `+dirty` when a version-relevant file of the deliverable or of a workspace it
 * depends on has uncommitted changes.
 */
export default class DescribeVersion {
  private static readonly HEAD = "HEAD";
  private static readonly DIRTY = "+dirty";

  public constructor(
    private readonly _git: GitCommandInterface,
    private readonly _readPackageVersion: ReadPackageVersion,
    private readonly _readReleaseTag: ReadReleaseTag,
    private readonly _listUncommittedFiles: ListUncommittedFiles,
    private readonly _listChangedWorkspaces: ListChangedWorkspaces,
    private readonly _listBumpedDeliverables: ListBumpedDeliverables,
  ) {}

  public run(workspace: Workspace): VersionDescriptionDto {
    const base = this.baseVersion(workspace);
    const tag = this._readReleaseTag.run(workspace);
    if (tag === undefined) {
      throw new Error(`${workspace.name} is a library; it has no version of its own`);
    }

    const since = this.commitsSince(tag);
    const version = since === undefined ? base : `${base}.${since}`;
    const dirty = this.isDirty(workspace);
    const label = dirty ? `${version}${DescribeVersion.DIRTY}` : version;
    return { version, label };
  }

  private baseVersion(workspace: Workspace): string {
    const text = this._readPackageVersion.run(workspace);
    const version = text === undefined ? undefined : SemVer.parse(text);
    if (version === undefined) {
      throw new Error(`${workspace.directory}/package.json has no x.y.z version`);
    }

    return version.toString();
  }

  /** Commits since the tag, or `undefined` when `HEAD` carries it. */
  private commitsSince(tag: string): number | undefined {
    const ref = `refs/tags/${tag}`;
    const listed = this._git.run(["tag", "--list", tag]);
    const range = listed.trim() === tag ? `${ref}..${DescribeVersion.HEAD}` : DescribeVersion.HEAD;
    const output = this._git.run(["rev-list", "--count", range]);
    const count = Number(output.trim());
    return count === 0 ? undefined : count;
  }

  private isDirty(workspace: Workspace): boolean {
    const files = this._listUncommittedFiles.run();
    const changed = this._listChangedWorkspaces.run(files);
    const bumped = this._listBumpedDeliverables.run(changed);
    return bumped.has(workspace.name);
  }
}
