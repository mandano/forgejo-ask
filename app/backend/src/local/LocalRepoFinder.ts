import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";
import type LocalCloneCatalog from "./LocalCloneCatalog";
import type LocalCloneDto from "./LocalCloneDto";
import type LocalRepoFinderInterface from "./LocalRepoFinderInterface";
import type LocalRepoIds from "./LocalRepoIds";
import type RemoteUrlMatcher from "./RemoteUrlMatcher";

/** Picks the local clones whose remotes point at the Forgejo repository asked about. */
export default class LocalRepoFinder implements LocalRepoFinderInterface {
  public constructor(
    private readonly _catalog: LocalCloneCatalog,
    private readonly _matcher: RemoteUrlMatcher,
    private readonly _ids: LocalRepoIds,
  ) {}

  public async find(repo: string): Promise<LocalRepoDto[]> {
    const clones = await this._catalog.current();
    const repos: LocalRepoDto[] = [];
    for (const clone of this.matching(clones, repo)) {
      const id = this._ids.of(clone.path);
      repos.push({ id, label: clone.label });
    }

    return repos;
  }

  public async pathOf(repo: string, id: string): Promise<string | undefined> {
    const clones = await this._catalog.fresh();
    for (const clone of this.matching(clones, repo)) {
      if (this._ids.of(clone.path) === id) {
        return clone.path;
      }
    }

    return undefined;
  }

  public async contains(repo: string, path: string): Promise<boolean> {
    const clones = await this._catalog.fresh();
    const matches = this.matching(clones, repo);
    return matches.some((clone) => clone.path === path);
  }

  private matching(clones: LocalCloneDto[], repo: string): LocalCloneDto[] {
    const matches: LocalCloneDto[] = [];
    for (const clone of clones) {
      if (clone.remoteUrls.some((url) => this._matcher.matches(url, repo))) {
        matches.push(clone);
      }
    }

    return matches;
  }
}
