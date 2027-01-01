import type Workspace from "./Workspace";

/**
 * The names of the workspaces that depend on the named one, directly or through other workspaces.
 * A dependency cycle ends the walk instead of looping.
 */
export default class ListDependents {
  public constructor(private readonly _workspaces: Workspace[]) {}

  public run(name: string): Set<string> {
    const dependents = new Set<string>();
    const pending = [name];
    let next = pending.pop();

    while (next !== undefined) {
      const direct = this.directDependents(next);
      for (const dependent of direct) {
        if (dependent !== name && !dependents.has(dependent)) {
          dependents.add(dependent);
          pending.push(dependent);
        }
      }

      next = pending.pop();
    }

    return dependents;
  }

  private directDependents(name: string): string[] {
    const names: string[] = [];
    for (const workspace of this._workspaces) {
      if (workspace.dependencies.includes(name)) {
        names.push(workspace.name);
      }
    }

    return names;
  }
}
