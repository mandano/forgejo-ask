import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";
import type LocalRepoFinderInterface from "../../src/local/LocalRepoFinderInterface";

/** Offers the same clones for every repository and records which repositories were asked about. */
export default class LocalRepoFinder implements LocalRepoFinderInterface {
  public readonly repos: string[] = [];

  public constructor(private readonly _clones: (LocalRepoDto & { path: string })[] = []) {}

  public async find(repo: string): Promise<LocalRepoDto[]> {
    this.repos.push(repo);
    const found: LocalRepoDto[] = [];
    for (const clone of this._clones) {
      found.push({ id: clone.id, label: clone.label });
    }

    return found;
  }

  public async pathOf(repo: string, id: string): Promise<string | undefined> {
    this.repos.push(repo);
    const clone = this._clones.find((entry) => entry.id === id);
    return clone === undefined ? undefined : clone.path;
  }

  public async contains(repo: string, path: string): Promise<boolean> {
    this.repos.push(repo);
    return this._clones.some((entry) => entry.path === path);
  }
}
