import type CommitLocationDto from "./CommitLocationDto";
import type CommitLocationParser from "./CommitLocationParser";
import type CommitShaReader from "./CommitShaReader";
import type FileLocationReader from "./FileLocationReader";
import type PageLocationDto from "./PageLocationDto";
import type PrLocationParser from "./PrLocationParser";

/** Tells which page this is: a PR's "Files changed", a commit, a file view, or neither. */
export default class PageLocationReader {
  public constructor(
    private readonly _prs: PrLocationParser,
    private readonly _commits: CommitLocationParser,
    private readonly _shas: CommitShaReader,
    private readonly _files: FileLocationReader,
  ) {}

  public read(pathname: string, page: Document): PageLocationDto | undefined {
    const pr = this._prs.parse(pathname);
    if (pr !== undefined) {
      return pr;
    }

    const commit = this.commit(pathname, page);
    if (commit !== undefined) {
      return commit;
    }

    return this._files.read(pathname, page);
  }

  private commit(pathname: string, page: Document): CommitLocationDto | undefined {
    const repo = this._commits.parse(pathname);
    const sha = repo === undefined ? undefined : this._shas.read(page, repo);
    if (repo === undefined || sha === undefined) {
      return undefined;
    }

    return { kind: "commit", owner: repo.owner, repo: repo.repo, sha };
  }
}
