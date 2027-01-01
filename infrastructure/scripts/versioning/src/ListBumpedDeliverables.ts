import type ListDependents from "./ListDependents";
import type ListLibraries from "./ListLibraries";

/**
 * Turns the changed workspaces into the deliverables to bump: the changed ones themselves, and every
 * deliverable that depends on a changed workspace, directly or through another one, because it
 * bundles that workspace's code. Libraries are never bumped.
 */
export default class ListBumpedDeliverables {
  public constructor(
    private readonly _listLibraries: ListLibraries,
    private readonly _listDependents: ListDependents,
  ) {}

  public run(changedWorkspaces: Set<string>): Set<string> {
    const libraries = this._listLibraries.run();
    const bumped = new Set<string>();

    for (const name of changedWorkspaces) {
      const dependents = this._listDependents.run(name);
      for (const candidate of [name, ...dependents]) {
        if (!libraries.has(candidate)) {
          bumped.add(candidate);
        }
      }
    }

    return bumped;
  }
}
