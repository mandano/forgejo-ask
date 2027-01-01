import type FileCommitDto from "./FileCommitDto";
import ForgejoSelectors from "./ForgejoSelectors";
import type RepoLocationDto from "./RepoLocationDto";

/**
 * Reads a file view's full sha and path from its "Permalink" or "Raw" link, since the URL may name a
 * branch, a tag or a short sha. Only a link into the page's own repository counts. A folder's page and
 * an image or binary file still have a box, but a README box is not the page's file, so it is skipped.
 */
export default class FileCommitReader {
  private static readonly SHA_AND_PATH = /^\/(?:src|raw)\/commit\/([0-9a-f]{40}|[0-9a-f]{64})\/(.+)$/;

  public read(page: Document, repo: RepoLocationDto): FileCommitDto | undefined {
    const box = page.querySelector(ForgejoSelectors.FILE_VIEW_BOX);
    if (box === null) {
      return undefined;
    }

    const prefix = `/${repo.owner}/${repo.repo}`;
    for (const link of box.querySelectorAll(ForgejoSelectors.FILE_VIEW_SHA_LINKS)) {
      const href = link.getAttribute("href");
      const commit = href === null ? undefined : this.commitOf(href, prefix);
      if (commit !== undefined) {
        return commit;
      }
    }

    return undefined;
  }

  private commitOf(href: string, prefix: string): FileCommitDto | undefined {
    const path = this.tryDecode(href);
    if (path === undefined || !path.startsWith(`${prefix}/`)) {
      return undefined;
    }

    const rest = path.slice(prefix.length);
    const match = FileCommitReader.SHA_AND_PATH.exec(rest);
    if (match === null) {
      return undefined;
    }

    const [, sha, filePath] = match;
    return sha === undefined || filePath === undefined ? undefined : { sha, path: filePath };
  }

  private tryDecode(href: string): string | undefined {
    try {
      return decodeURIComponent(href);
    } catch {
      return undefined;
    }
  }
}
