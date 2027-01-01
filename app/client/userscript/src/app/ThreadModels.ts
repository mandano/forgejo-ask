import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModelOptionDto from "@forgejo-ask/shared/ModelOptionDto";
import type RepoSettingsStoreInterface from "../settings/RepoSettingsStoreInterface";
import type SettingsStoreInterface from "../settings/SettingsStoreInterface";
import type BackendCapabilities from "./BackendCapabilities";
import type ModelResolver from "./ModelResolver";

/** Answers which models a thread may pick for a mode, and which one it uses. */
export default class ThreadModels {
  public constructor(
    private readonly _capabilities: BackendCapabilities,
    private readonly _repoSettings: RepoSettingsStoreInterface,
    private readonly _settings: SettingsStoreInterface,
    private readonly _resolver: ModelResolver,
  ) {}

  /** The models that can answer in `mode` (the backend's default mode when undefined); empty while the backend is unknown. */
  public offered(mode: AskMode | undefined): ModelOptionDto[] {
    const capabilities = this._capabilities.current;
    if (capabilities === undefined) {
      return [];
    }

    const effective = mode ?? capabilities.defaultMode;
    const models: ModelOptionDto[] = [];
    for (const model of capabilities.models) {
      if (model.modes.includes(effective)) {
        models.push(model);
      }
    }

    return models;
  }

  /**
   * The model to send. A thread with an answer keeps its model; one from before models could be
   * chosen has none, so the backend's default applies. A thread without an answer takes its pick,
   * else the repository's, else the global setting, as far as the model can answer in `mode`.
   */
  public modelFor(threadModel: string | undefined, hasAnswer: boolean, mode: AskMode | undefined): string | undefined {
    if (hasAnswer) {
      return threadModel;
    }

    const repo = this._repoSettings.load();
    const global = this._settings.load();
    const candidates = [threadModel, repo.model, global.defaultModel];
    return this._resolver.resolve(candidates, mode, this._capabilities.current);
  }

  /** The backend's entry for `id`; undefined while the backend is unknown or when it doesn't list the model. */
  public find(id: string): ModelOptionDto | undefined {
    const models = this._capabilities.current?.models ?? [];
    for (const model of models) {
      if (model.id === id) {
        return model;
      }
    }

    return undefined;
  }

  /** Whether the backend answered, so an unset model can be named. */
  public get isKnown(): boolean {
    return this._capabilities.current !== undefined;
  }

  /** The backend's default model; undefined while it is unknown or can't choose models. */
  public get defaultModel(): string | undefined {
    return this._capabilities.current?.defaultModel;
  }
}
