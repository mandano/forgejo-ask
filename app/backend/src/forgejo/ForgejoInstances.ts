import type ForgejoInstanceDto from "./ForgejoInstanceDto";

/**
 * The Forgejo instances this backend serves, in the order `FORGEJO_ASK_ALLOWED_ORIGIN` lists them.
 *
 * It also makes the keys that name a repository inside the backend: `{origin}/{owner}/{name}`. Two
 * instances can both have an `alice/app`, so clones, worktrees, sessions and locks go by the key and
 * never by `owner/name` alone. Data from before several instances could be served has no origin; it
 * belongs to the first one.
 */
export default class ForgejoInstances {
  private readonly _first: ForgejoInstanceDto;

  public constructor(public readonly all: readonly ForgejoInstanceDto[]) {
    const first = all[0];
    if (first === undefined) {
      throw new Error("at least one Forgejo instance is needed");
    }

    this._first = first;
  }

  public get origins(): string[] {
    return this.all.map((instance) => instance.origin);
  }

  /** Whether the key names its instance. Only data from before several instances doesn't. */
  public static isQualified(repo: string): boolean {
    return repo.startsWith("http://") || repo.startsWith("https://");
  }

  /** The key of a repository; `name` is validated `owner/name`. */
  public keyOf(origin: string, name: string): string {
    return `${origin}/${name}`;
  }

  /** The key as it is, or for a plain `owner/name` the key on the first instance. */
  public qualify(repo: string): string {
    return ForgejoInstances.isQualified(repo) ? repo : this.keyOf(this._first.origin, repo);
  }

  /** `owner/name` of a key. */
  public nameOf(repo: string): string {
    const key = this.qualify(repo);
    const instance = this.instanceOf(key);
    return key.slice(instance.origin.length + 1);
  }

  /** Throws for a key whose instance is no longer listed. */
  public instanceOf(repo: string): ForgejoInstanceDto {
    const key = this.qualify(repo);
    for (const instance of this.all) {
      if (key.startsWith(`${instance.origin}/`)) {
        return instance;
      }
    }

    throw new Error("the repository's Forgejo is not in FORGEJO_ASK_ALLOWED_ORIGIN");
  }

  public cloneUrl(repo: string): string {
    const instance = this.instanceOf(repo);
    const name = this.nameOf(repo);
    return `${instance.url}/${name}.git`;
  }
}
