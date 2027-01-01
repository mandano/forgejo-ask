import type ForgejoInstances from "../forgejo/ForgejoInstances";
import type RemoteUrlParser from "./RemoteUrlParser";

/**
 * Tells whether a git remote URL points at a repository of a Forgejo instance: the same host
 * (scheme, user and port ignored, so HTTP and SSH remotes both match) and the same `owner/name`,
 * ignoring case and `.git`. A Forgejo below a sub-path (`https://host/git`) matches with and
 * without that prefix, since SSH remotes don't carry it.
 */
export default class RemoteUrlMatcher {
  public constructor(
    private readonly _parser: RemoteUrlParser,
    private readonly _instances: ForgejoInstances,
  ) {}

  /** `repo` is the repository's key. */
  public matches(remoteUrl: string, repo: string): boolean {
    const location = this._parser.parse(remoteUrl);
    const instance = this._instances.instanceOf(repo);
    const url = new URL(instance.url);
    if (location === undefined || location.host !== url.hostname.toLowerCase()) {
      return false;
    }

    const basePath = url.pathname.toLowerCase().replace(/^\/+/, "").replace(/\/+$/, "");
    const name = this._instances.nameOf(repo).toLowerCase();
    return location.path === name || location.path === `${basePath}/${name}`;
  }
}
