import type ThreadScopeDto from "./ThreadScopeDto";

/**
 * The root-relative link to the page a thread was asked on, like the `.diff` loads: a PR's
 * "Files changed", a commit, or a file view of the thread's file.
 */
export default class ThreadPageUrl {
  public build(scope: ThreadScopeDto, filePath: string | undefined): string {
    const repo = `/${encodeURIComponent(scope.owner)}/${encodeURIComponent(scope.repo)}`;
    if (scope.kind === "pr") {
      return `${repo}/pulls/${scope.number}/files`;
    }

    if (scope.kind === "commit") {
      return `${repo}/commit/${scope.sha}`;
    }

    const ref = this.segments(scope.ref);
    const view = `${repo}/src/${scope.refKind}/${ref}`;
    if (filePath === undefined) {
      return view;
    }

    const path = this.segments(filePath);
    return `${view}/${path}`;
  }

  /** Encodes each part of a slash-separated name, keeping the slashes. */
  private segments(name: string): string {
    const parts = name.split("/");
    const encoded = parts.map((part) => encodeURIComponent(part));
    return encoded.join("/");
  }
}
