import type ChooseDiffBases from "./ChooseDiffBases";
import type ListBumpedDeliverables from "./ListBumpedDeliverables";
import type ListChangedWorkspaces from "./ListChangedWorkspaces";
import type ListUnreleasedFiles from "./ListUnreleasedFiles";
import type WriteChangeset from "./WriteChangeset";

/**
 * Files changed since the newest releases → owning workspaces (version-relevant files only) →
 * the deliverables to bump, with a changed library standing for its dependents → one patch
 * changeset, or none when nothing version-relevant changed. Returns the changeset's path.
 */
export default class GenerateChangesets {
  public constructor(
    private readonly _chooseDiffBases: ChooseDiffBases,
    private readonly _listUnreleasedFiles: ListUnreleasedFiles,
    private readonly _listChangedWorkspaces: ListChangedWorkspaces,
    private readonly _listBumpedDeliverables: ListBumpedDeliverables,
    private readonly _writeChangeset: WriteChangeset,
  ) {}

  public run(before: string, after: string, id: string): string | undefined {
    const bases = this._chooseDiffBases.run(before, after);
    const files = this._listUnreleasedFiles.run(bases, after);
    const changed = this._listChangedWorkspaces.run(files);
    const bumped = this._listBumpedDeliverables.run(changed);
    if (bumped.size === 0) {
      return undefined;
    }

    return this._writeChangeset.run(id, bumped);
  }
}
