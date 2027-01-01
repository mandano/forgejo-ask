import ForgejoSelectors from "./ForgejoSelectors";
import type RepoLocationDto from "./RepoLocationDto";

/**
 * Reads a commit page's full sha from its "Browse source" or "Download diff file" link, or in a PR from
 * the link on the commit's sha, since the URL may hold a short sha. Only a link into the page's own repository counts.
 */
export default class CommitShaReader {
  private static readonly SHA_AT_END = /\/(?:src\/)?commit\/([0-9a-f]{40}|[0-9a-f]{64})(?:\.diff)?$/;

  public read(page: Document, repo: RepoLocationDto): string | undefined {
    const prefix = `/${repo.owner}/${repo.repo}/`;
    for (const link of page.querySelectorAll(ForgejoSelectors.COMMIT_SHA_LINKS)) {
      const href = link.getAttribute("href");
      const sha = href === null ? undefined : this.shaOf(href, prefix);
      if (sha !== undefined) {
        return sha;
      }
    }

    return undefined;
  }

  private shaOf(href: string, prefix: string): string | undefined {
    const path = this.tryDecode(href);
    if (path === undefined || !path.startsWith(prefix)) {
      return undefined;
    }

    const match = CommitShaReader.SHA_AT_END.exec(path);
    return match === null ? undefined : match[1];
  }

  private tryDecode(href: string): string | undefined {
    try {
      return decodeURIComponent(href);
    } catch {
      return undefined;
    }
  }
}
