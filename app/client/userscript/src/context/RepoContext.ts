import BackendCapabilities from "../app/BackendCapabilities";
import LocalRepoChooser from "../app/LocalRepoChooser";
import ModeResolver from "../app/ModeResolver";
import type PageLocationDto from "../forgejo/PageLocationDto";
import RepoSettingsGuard from "../settings/RepoSettingsGuard";
import RepoSettingsStore from "../settings/RepoSettingsStore";
import type BackendContext from "./BackendContext";
import type StorageContext from "./StorageContext";

/** This repository's settings and what the backend offers for it (kept in memory only). */
export default class RepoContext {
  private _capabilities: BackendCapabilities | undefined;
  private _settings: RepoSettingsStore | undefined;
  private _localRepos: LocalRepoChooser | undefined;
  private _modeResolver: ModeResolver | undefined;

  public constructor(
    private readonly _location: PageLocationDto,
    private readonly _storage: StorageContext,
    private readonly _backend: BackendContext,
  ) {}

  public get location(): PageLocationDto {
    return this._location;
  }

  public get capabilities(): BackendCapabilities {
    if (this._capabilities === undefined) {
      const location = this._location;
      this._capabilities = new BackendCapabilities(this._backend.capabilitiesClient, `${location.owner}/${location.repo}`);
    }

    return this._capabilities;
  }

  public get settings(): RepoSettingsStore {
    if (this._settings === undefined) {
      const guard = new RepoSettingsGuard(this._storage.modeGuard);
      this._settings = new RepoSettingsStore(this._storage.values, guard, this._location);
    }

    return this._settings;
  }

  public get localRepos(): LocalRepoChooser {
    if (this._localRepos === undefined) {
      this._localRepos = new LocalRepoChooser();
    }

    return this._localRepos;
  }

  public get modeResolver(): ModeResolver {
    if (this._modeResolver === undefined) {
      this._modeResolver = new ModeResolver();
    }

    return this._modeResolver;
  }
}
