import type AskMode from "@forgejo-ask/shared/AskMode";
import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";
import type ModelOptionDto from "@forgejo-ask/shared/ModelOptionDto";
import type BackendCapabilities from "../app/BackendCapabilities";
import type LocalRepoChooser from "../app/LocalRepoChooser";
import type ModeResolver from "../app/ModeResolver";
import type BackendOutage from "../backend/BackendOutage";
import type RepoCacheClientInterface from "../backend/RepoCacheClientInterface";
import type OutageLabels from "../ui/OutageLabels";
import type RepoCacheClearNote from "./RepoCacheClearNote";
import type RepoSettingsDto from "./RepoSettingsDto";
import type RepoSettingsStoreInterface from "./RepoSettingsStoreInterface";
import type RepoSettingsViewDto from "./RepoSettingsViewDto";
import type SettingsInputDto from "./SettingsInputDto";

/**
 * The repository part of the settings popup: its mode and model, the local clone to borrow from, and whether
 * the backend keeps its clone. Turning keeping off, or forgetting the settings, also asks the
 * backend to delete the kept clone.
 */
export default class RepoSettingsForm {
  /** Follows the reason the backend didn't answer, such as "The backend rejected the secret". */
  public static readonly CLONES_UNKNOWN = ", so its local clones are unknown.";
  public static readonly NONE_FOUND = "The backend found no local clone of this repository. Checkouts fetch from Forgejo.";
  public static readonly UNKNOWN_CLONE = "That local clone is no longer offered. Open the settings again.";

  public constructor(
    private readonly _store: RepoSettingsStoreInterface,
    private readonly _capabilities: BackendCapabilities,
    private readonly _chooser: LocalRepoChooser,
    private readonly _resolver: ModeResolver,
    private readonly _cache: RepoCacheClientInterface,
    private readonly _clearNote: RepoCacheClearNote,
    private readonly _outages: OutageLabels,
  ) {}

  /** The modes the backend allows; undefined while it is unknown. */
  public get allowedModes(): AskMode[] | undefined {
    return this._capabilities.current?.modes;
  }

  /** The mode the backend uses when nothing is set; undefined while it is unknown. */
  public get backendDefaultMode(): AskMode | undefined {
    return this._capabilities.current?.defaultMode;
  }

  /**
   * The mode a thread of this repository gets without a mode of its own: the global one, unless
   * the backend turned it off, else the backend's default. Undefined while neither is known.
   */
  public fallbackMode(globalMode: AskMode | undefined): AskMode | undefined {
    const capabilities = this._capabilities.current;
    return this._resolver.resolve(undefined, undefined, globalMode, capabilities);
  }

  /** The models the backend lists; undefined while it is unknown. */
  public get offeredModels(): ModelOptionDto[] | undefined {
    return this._capabilities.current?.models;
  }

  /** Whether the backend answered, so an unset model can be named. */
  public get backendKnown(): boolean {
    return this._capabilities.current !== undefined;
  }

  /** Why the backend didn't answer; undefined before its first reply and while it is known. */
  public get outage(): BackendOutage | undefined {
    return this._capabilities.outage;
  }

  /** The model the backend uses when nothing is set; undefined while it is unknown or can't choose models. */
  public get backendDefaultModel(): ModelOptionDto | undefined {
    const id = this._capabilities.current?.defaultModel;
    return id === undefined ? undefined : this.findModel(id);
  }

  /**
   * The model a thread of this repository gets without a model of its own: the global one, unless
   * the backend doesn't list it, else the backend's default. Undefined while neither is known.
   */
  public fallbackModel(globalModel: string | undefined): ModelOptionDto | undefined {
    const listed = globalModel === undefined ? undefined : this.findModel(globalModel);
    return listed ?? this.backendDefaultModel;
  }

  /** The repository's saved model; undefined for none. */
  public savedModel(): string | undefined {
    return this._store.load().model;
  }

  /** Asks the backend again, so the popup shows the clones it finds now. */
  public refresh(): Promise<void> {
    return this._capabilities.refresh();
  }

  /** The unset labels name the choices that fall back to the mode and model for all repositories. */
  public view(unsetModeLabel: string, unsetModelLabel: string): RepoSettingsViewDto {
    const saved = this._store.load();
    const offered = this._capabilities.current?.localRepos;
    const localRepoId = this._chooser.choose(saved.localRepoId, offered);
    const view: RepoSettingsViewDto = {
      name: this._capabilities.repo,
      unsetModeLabel,
      unsetModelLabel,
      localRepos: offered === undefined ? [] : [...offered],
      localRepoNote: this.note(offered, localRepoId),
      keepRepoCache: saved.keepRepoCache === true,
    };
    if (saved.mode !== undefined) {
      view.mode = saved.mode;
    }
    if (saved.model !== undefined) {
      view.model = saved.model;
    }
    if (localRepoId !== undefined) {
      view.localRepoId = localRepoId;
    }

    const days = this._capabilities.current?.repoCacheDays;
    if (days !== undefined) {
      view.repoCacheNote = this.cacheNote(days);
    }

    return view;
  }

  /** An error message, or undefined when the input can be saved. */
  public validate(input: SettingsInputDto): string | undefined {
    const offered = this._capabilities.current?.localRepos;
    if (input.localRepoId === undefined || offered === undefined) {
      return undefined;
    }

    const known = this.find(offered, input.localRepoId);
    return known === undefined ? RepoSettingsForm.UNKNOWN_CLONE : undefined;
  }

  public save(input: SettingsInputDto): void {
    const saved = this._store.load();
    // Without a reply there was nothing to pick, so the saved clone stays.
    const offered = this._capabilities.current?.localRepos;
    const localRepoId = offered === undefined ? saved.localRepoId : input.localRepoId;
    // Without the checkbox, the saved choice stays.
    const keep = input.keepRepoCache ?? saved.keepRepoCache === true;
    const settings: RepoSettingsDto = { mode: input.repoMode, model: input.repoModel, localRepoId };
    if (keep) {
      settings.keepRepoCache = true;
    }
    this._store.save(settings);

    if (saved.keepRepoCache === true && !keep) {
      void this._cache.clear(this._capabilities.repo);
    }
  }

  public forget(): void {
    const saved = this._store.load();
    this._store.forget();
    if (saved.keepRepoCache === true) {
      void this._cache.clear(this._capabilities.repo);
    }
  }

  /** Asks the backend to delete the repository's cached code; resolves with what happened, in words. */
  public async clearCache(): Promise<string> {
    const result = await this._cache.clear(this._capabilities.repo);
    return this._clearNote.text(result);
  }

  private cacheNote(days: number): string {
    const span = days === 1 ? "1 day" : `${days} days`;
    return `A kept clone is deleted ${span} after its last use.`;
  }

  private note(offered: LocalRepoDto[] | undefined, chosen: string | undefined): string {
    if (offered === undefined) {
      const sentence = this._outages.sentence(this._capabilities.outage);
      return `${sentence}${RepoSettingsForm.CLONES_UNKNOWN}`;
    }

    if (offered.length === 0) {
      return RepoSettingsForm.NONE_FOUND;
    }

    const repo = chosen === undefined ? undefined : this.find(offered, chosen);
    if (repo === undefined) {
      return "Several local clones found. Pick one to make checkouts faster.";
    }

    return `Checkouts borrow git objects from ${repo.label}. Your folder is only read, never written.`;
  }

  private findModel(id: string): ModelOptionDto | undefined {
    const models = this._capabilities.current?.models ?? [];
    for (const model of models) {
      if (model.id === id) {
        return model;
      }
    }

    return undefined;
  }

  private find(offered: LocalRepoDto[], id: string): LocalRepoDto | undefined {
    for (const repo of offered) {
      if (repo.id === id) {
        return repo;
      }
    }

    return undefined;
  }
}
