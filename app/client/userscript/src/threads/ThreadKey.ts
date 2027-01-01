import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type PageLocationDto from "../forgejo/PageLocationDto";

/**
 * Storage keys: `forgejo-ask:{owner}/{repo}:{pr}:{file}:{side}{line}`, `…:{file}:file` for a file thread,
 * `…:{file}:orphan-{side}{line}` for a line thread whose line is gone, or `…:{pr}:pr` for a PR thread.
 * A commit's threads use `commit:{sha}` in place of `{pr}`, and `…:commit:{sha}:commit` for the whole
 * commit. A file view's threads use `src:{refKind}:{ref}`, so they follow a branch or tag rather than a
 * commit, and a commit view's never equal a commit page's. A PR number is all digits and neither
 * `commit` nor `src` is, and a git ref can't hold `:`, so no two kinds of page share a key.
 * A file key always ends in `:file`, `:{side}{line}` or `:orphan-{side}{line}`, and the anchor has no
 * colon, so no file path can produce another kind of key. The side+line part is the same in split
 * and unified view.
 */
export default class ThreadKey {
  public static readonly NAMESPACE = "forgejo-ask:";
  private static readonly ORPHAN_PREFIX = "orphan-";

  public build(location: PageLocationDto, filePath: string | undefined, line: LineAnchorDto | undefined, orphaned = false): string {
    const prefix = this.scope(location);
    if (filePath === undefined) {
      return `${prefix}${location.kind}`;
    }

    if (line === undefined) {
      return `${prefix}${filePath}:file`;
    }

    const orphan = orphaned ? ThreadKey.ORPHAN_PREFIX : "";
    return `${prefix}${filePath}:${orphan}${line.side}${line.number}`;
  }

  /**
   * The prefix shared by every thread of one PR, commit or viewed file. A file view's prefix also
   * matches a path that starts with its path and a colon, so its threads must be checked for their path.
   */
  public prefix(location: PageLocationDto): string {
    const scope = this.scope(location);
    return location.kind === "file" ? `${scope}${location.path}:` : scope;
  }

  private scope(location: PageLocationDto): string {
    const repo = `${ThreadKey.NAMESPACE}${location.owner}/${location.repo}`;
    if (location.kind === "pr") {
      return `${repo}:${location.number}:`;
    }

    if (location.kind === "commit") {
      return `${repo}:commit:${location.sha}:`;
    }

    return `${repo}:src:${location.refKind}:${location.ref}:`;
  }
}
