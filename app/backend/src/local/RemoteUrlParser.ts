import type RemoteLocationDto from "./RemoteLocationDto";

/**
 * Reads the host and repository path from a git remote URL: `scheme://[user@]host[:port]/path`
 * (http, https, ssh, git) and the scp-like `[user@]host:path`. Local paths and `file://` URLs have
 * no host and give `undefined`.
 */
export default class RemoteUrlParser {
  private static readonly SCHEME = /^[a-z][a-z0-9+.-]*:\/\//i;
  private static readonly SCP_LIKE = /^(?:[^@/]+@)?([^:/]+):(.+)$/;

  public parse(url: string): RemoteLocationDto | undefined {
    const trimmed = url.trim();
    if (RemoteUrlParser.SCHEME.test(trimmed)) {
      return this.parseUrl(trimmed);
    }

    return this.parseScpLike(trimmed);
  }

  private parseUrl(url: string): RemoteLocationDto | undefined {
    if (!URL.canParse(url)) {
      return undefined;
    }

    // Not decoded: repository names have no characters that need percent-encoding.
    const parsed = new URL(url);
    return this.location(parsed.hostname, parsed.pathname);
  }

  private parseScpLike(url: string): RemoteLocationDto | undefined {
    const match = RemoteUrlParser.SCP_LIKE.exec(url);
    if (match === null) {
      return undefined;
    }

    const [, host = "", path = ""] = match;
    return this.location(host, path);
  }

  private location(host: string, path: string): RemoteLocationDto | undefined {
    const normalized = path
      .toLowerCase()
      .replace(/^\/+/, "")
      .replace(/\/+$/, "")
      .replace(/\.git$/, "");
    if (host === "" || normalized === "") {
      return undefined;
    }

    return { host: host.toLowerCase(), path: normalized };
  }
}
