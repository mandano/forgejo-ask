import type AskMode from "@forgejo-ask/shared/AskMode";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ModelLabels from "../ui/ModelLabels";
import ModeLabels from "../ui/ModeLabels";
import type ModeOptionDto from "../ui/ModeOptionDto";
import type ModelSettingChoices from "./ModelSettingChoices";
import type RepoSettingsForm from "./RepoSettingsForm";
import type SettingsInputDto from "./SettingsInputDto";
import type SettingsStoreInterface from "./SettingsStoreInterface";
import type SettingsViewDto from "./SettingsViewDto";

/**
 * The state and rules of the settings popup. The secret is never handed to the view: an empty
 * secret field keeps the stored one. Saving asks the backend again, since URL or secret may
 * have changed.
 */
export default class SettingsForm {
  public static readonly BAD_URL = "The backend URL must start with http:// or https://.";

  public constructor(
    private readonly _settings: SettingsStoreInterface,
    private readonly _labels: ModeLabels,
    private readonly _modelLabels: ModelLabels,
    private readonly _modelChoices: ModelSettingChoices,
    private readonly _repo: RepoSettingsForm | undefined,
  ) {}

  /** Asks the backend for this repository's clones and models, then returns what the popup shows. */
  public async open(): Promise<SettingsViewDto> {
    await this._repo?.refresh();

    const settings = this._settings.load();
    const savedModels = [settings.defaultModel, this._repo?.savedModel()];
    const view: SettingsViewDto = {
      backendUrl: settings.backendUrl,
      secretSet: settings.secret !== "",
      unsetModeLabel: this.unsetModeLabel(),
      modes: this.modes(),
      unsetModelLabel: this.unsetModelLabel(),
      models: this._modelChoices.build(this._repo?.offeredModels, this._repo?.allowedModes, savedModels),
      showPageButton: settings.showPageButton === true,
      showFileButtons: settings.showFileButtons === true,
      lineButtonsAtEnd: settings.lineButtonsAtEnd === true,
    };
    if (settings.defaultMode !== undefined) {
      view.defaultMode = settings.defaultMode;
    }
    if (settings.defaultModel !== undefined) {
      view.defaultModel = settings.defaultModel;
    }
    if (this._repo !== undefined) {
      const fallback = this._repo.fallbackMode(settings.defaultMode);
      const repoUnsetLabel = this._labels.sameAsAbove(fallback);
      const fallbackModel = this._repo.fallbackModel(settings.defaultModel);
      const repoUnsetModelLabel = this._modelLabels.sameAsAbove(fallbackModel);
      view.repo = this._repo.view(repoUnsetLabel, repoUnsetModelLabel);
    }

    return view;
  }

  /** Saves the input; returns an error message instead when it isn't valid. */
  public save(input: SettingsInputDto): string | undefined {
    const backendUrl = input.backendUrl.trim();
    if (!this.isHttpUrl(backendUrl)) {
      return SettingsForm.BAD_URL;
    }

    const repoError = this._repo?.validate(input);
    if (repoError !== undefined) {
      return repoError;
    }

    const current = this._settings.load();
    const secret = input.secret.trim();
    this._settings.save({
      backendUrl,
      secret: secret === "" ? current.secret : secret,
      defaultMode: input.defaultMode,
      defaultModel: input.defaultModel,
      showPageButton: input.showPageButton,
      showFileButtons: input.showFileButtons,
      lineButtonsAtEnd: input.lineButtonsAtEnd,
    });
    this._repo?.save(input);
    void this._repo?.refresh();
    return undefined;
  }

  /** Deletes this repository's settings (and its kept clone); the global ones stay. */
  public forgetRepo(): void {
    this._repo?.forget();
  }

  /** Asks the backend to delete this repository's cached code; resolves with what happened, in words. */
  public async clearRepoCache(): Promise<string | undefined> {
    return this._repo?.clearCache();
  }

  /** Outside a pull request the backend isn't asked, so its default is unknown for another reason. */
  private unsetModeLabel(): string {
    if (this._repo === undefined) {
      return ModeLabels.UNASKED_DEFAULT;
    }

    const backendDefault = this._repo.backendDefaultMode;
    return this._labels.defaultText(backendDefault, this._repo.outage);
  }

  private unsetModelLabel(): string {
    if (this._repo === undefined) {
      return ModelLabels.UNASKED_DEFAULT;
    }

    const backendDefault = this._repo.backendDefaultModel;
    return this._modelLabels.defaultText(backendDefault, this._repo.backendKnown, this._repo.outage);
  }

  private modes(): ModeOptionDto[] {
    const allowed = this._repo?.allowedModes;
    const options: ModeOptionDto[] = [];
    for (const mode of AskModeGuard.MODES) {
      const text = this._labels.text(mode);
      const label = this.isOff(mode, allowed) ? `${text} (not enabled on the backend)` : text;
      options.push({ mode, label });
    }

    return options;
  }

  private isOff(mode: AskMode, allowed: AskMode[] | undefined): boolean {
    return allowed !== undefined && !allowed.includes(mode);
  }

  private isHttpUrl(value: string): boolean {
    const url = URL.parse(value);
    return url !== null && (url.protocol === "http:" || url.protocol === "https:");
  }
}
