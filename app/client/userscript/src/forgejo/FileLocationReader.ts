import type FileCommitReader from "./FileCommitReader";
import type FileLocationDto from "./FileLocationDto";
import type FileViewPathParser from "./FileViewPathParser";

/**
 * Reads a file view's location: ref kind from the URL, sha and path from the page, and the ref as what
 * the URL holds between them. Nothing when the URL isn't `/{owner}/{repo}/src/{kind}/{ref}/{path}` for
 * that path, so a branch `feat` and a path `x/a.ts` can't be mistaken for a branch `feat/x`. A commit
 * view counts only when its URL holds the full sha, which is then its ref.
 */
export default class FileLocationReader {
  public constructor(
    private readonly _paths: FileViewPathParser,
    private readonly _commits: FileCommitReader,
  ) {}

  public read(pathname: string, page: Document): FileLocationDto | undefined {
    const view = this._paths.parse(pathname);
    const commit = view === undefined ? undefined : this._commits.read(page, view);
    if (view === undefined || commit === undefined) {
      return undefined;
    }

    const suffix = `/${commit.path}`;
    const ref = view.refAndPath.endsWith(suffix) ? view.refAndPath.slice(0, -suffix.length) : "";
    if (ref === "" || (view.refKind === "commit" && ref !== commit.sha)) {
      return undefined;
    }

    return { kind: "file", owner: view.owner, repo: view.repo, refKind: view.refKind, ref, sha: commit.sha, path: commit.path };
  }
}
