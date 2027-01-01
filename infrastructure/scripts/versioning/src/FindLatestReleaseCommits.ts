import type GitCommandInterface from "./GitCommandInterface";

/**
 * The newest release commits reachable from `after`: commits whose subject starts with
 * `chore(release):`, reached through any parent, that no other reachable release commit contains.
 * Usually that is exactly one commit.
 *
 * All parents count, not only first parents: a `git pull` that merges the remote `main` into an
 * unpushed local `main` reaches the remote's release commit only through the second parent.
 * Following first parents alone finds an older release there and bumps the already released
 * changes again.
 *
 * Several commits come back only when releases happened on separate lines of history that were
 * merged afterwards, such as a local hook release and a CI release. An empty list means there is
 * no release commit yet.
 */
export default class FindLatestReleaseCommits {
  private static readonly RELEASE_PREFIX = "chore(release):";

  public constructor(private readonly _git: GitCommandInterface) {}

  public run(after: string): string[] {
    const latest: string[] = [];
    let next = this.newestReleaseOutside(after, latest);

    while (next !== undefined) {
      latest.push(next);
      next = this.newestReleaseOutside(after, latest);
    }

    return latest;
  }

  // --topo-order lists every commit before its ancestors, so the first release commit that none
  // of `known` contains is contained in no other one either.
  private newestReleaseOutside(after: string, known: string[]): string | undefined {
    const args = ["log", "--topo-order", "--format=%H %s", after];
    if (known.length > 0) {
      args.push("--not", ...known);
    }

    const log = this._git.run(args);
    const lines = log.split("\n");

    for (const line of lines) {
      const separator = line.indexOf(" ");
      const subject = line.slice(separator + 1);
      if (separator > 0 && subject.startsWith(FindLatestReleaseCommits.RELEASE_PREFIX)) {
        return line.slice(0, separator);
      }
    }

    return undefined;
  }
}
