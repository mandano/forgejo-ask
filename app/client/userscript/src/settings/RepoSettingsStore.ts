import type RepoLocationDto from "../forgejo/RepoLocationDto";
import type RepoSettingsDto from "./RepoSettingsDto";
import type RepoSettingsGuard from "./RepoSettingsGuard";
import type RepoSettingsStoreInterface from "./RepoSettingsStoreInterface";
import type ValueStoreInterface from "./ValueStoreInterface";

/**
 * Keeps one repository's settings as JSON under `repo:{owner}/{name}` in the userscript
 * manager's storage, which Forgejo's page scripts can't read. Empty settings remove the key.
 */
export default class RepoSettingsStore implements RepoSettingsStoreInterface {
  public constructor(
    private readonly _values: ValueStoreInterface,
    private readonly _guard: RepoSettingsGuard,
    private readonly _location: RepoLocationDto,
  ) {}

  public load(): RepoSettingsDto {
    const stored = this._values.get(this.key());
    if (typeof stored !== "string") {
      return {};
    }

    const json = this.tryParse(stored);
    return this._guard.check(json);
  }

  public save(settings: RepoSettingsDto): void {
    const empty = settings.mode === undefined && settings.model === undefined && settings.localRepoId === undefined;
    if (empty && settings.keepRepoCache === undefined) {
      this.forget();
      return;
    }

    const json = JSON.stringify(settings);
    this._values.set(this.key(), json);
  }

  public forget(): void {
    this._values.remove(this.key());
  }

  private key(): string {
    return `repo:${this._location.owner}/${this._location.repo}`;
  }

  private tryParse(stored: string): unknown {
    try {
      return JSON.parse(stored);
    } catch {
      return undefined;
    }
  }
}
