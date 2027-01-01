import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";
import type ModelOptionDto from "@forgejo-ask/shared/ModelOptionDto";
import type TargetKind from "@forgejo-ask/shared/TargetKind";
import type TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";

/**
 * Narrows a `GET /v1/repos/{owner}/{name}/capabilities` reply. Modes this userscript doesn't know, malformed local
 * clones and malformed models are dropped; a reply without a known default mode is rejected. A
 * reply without models (a backend that can't choose them) gets none, and a default model that
 * isn't listed is dropped. A `repoCacheDays` that isn't a positive whole number is dropped, as if
 * the backend couldn't keep clones. A reply without `targets` comes from a backend before commit and file questions,
 * which answers PR questions only; unknown target kinds are dropped.
 */
export default class CapabilitiesGuard {
  public constructor(
    private readonly _modes: AskModeGuard,
    private readonly _targets: TargetKindGuard,
  ) {}

  public check(value: unknown): CapabilitiesDto | undefined {
    if (typeof value !== "object" || value === null) {
      return undefined;
    }

    if (!("modes" in value) || !("defaultMode" in value) || !("localRepos" in value)) {
      return undefined;
    }

    const defaultMode = this._modes.check(value.defaultMode);
    if (defaultMode === undefined || !Array.isArray(value.modes) || !Array.isArray(value.localRepos)) {
      return undefined;
    }

    const modes = this.modes(value.modes);
    const localRepos = this.localRepos(value.localRepos);
    const rawModels = "models" in value ? value.models : undefined;
    const models = Array.isArray(rawModels) ? this.models(rawModels) : [];
    const rawTargets = "targets" in value ? value.targets : undefined;
    const targets: TargetKind[] = Array.isArray(rawTargets) ? this.targets(rawTargets) : ["pr"];
    const capabilities: CapabilitiesDto = { modes, defaultMode, targets, localRepos, models };
    const defaultModel = "defaultModel" in value ? value.defaultModel : undefined;
    if (this.isListed(models, defaultModel)) {
      capabilities.defaultModel = defaultModel;
    }

    const repoCacheDays = "repoCacheDays" in value ? value.repoCacheDays : undefined;
    if (typeof repoCacheDays === "number" && Number.isInteger(repoCacheDays) && repoCacheDays > 0) {
      capabilities.repoCacheDays = repoCacheDays;
    }

    return capabilities;
  }

  private isListed(models: ModelOptionDto[], id: unknown): id is string {
    for (const model of models) {
      if (model.id === id) {
        return true;
      }
    }

    return false;
  }

  /** Each id once; an entry without a known mode can't be picked, so it is dropped too. */
  private models(values: unknown[]): ModelOptionDto[] {
    const models: ModelOptionDto[] = [];
    for (const value of values) {
      const model = this.model(value);
      if (model !== undefined && model.modes.length > 0 && !this.isListed(models, model.id)) {
        models.push(model);
      }
    }

    return models;
  }

  private model(value: unknown): ModelOptionDto | undefined {
    if (typeof value !== "object" || value === null) {
      return undefined;
    }

    if (!("id" in value) || !("label" in value) || !("retention" in value) || !("modes" in value)) {
      return undefined;
    }

    const { id, label, retention, modes } = value;
    if (typeof id !== "string" || id === "" || typeof label !== "string" || typeof retention !== "string" || !Array.isArray(modes)) {
      return undefined;
    }

    const known = this.modes(modes);
    return { id, label: label === "" ? id : label, retention, modes: known };
  }

  private modes(values: unknown[]): AskMode[] {
    const modes: AskMode[] = [];
    for (const value of values) {
      const mode = this._modes.check(value);
      if (mode !== undefined && !modes.includes(mode)) {
        modes.push(mode);
      }
    }

    return modes;
  }

  private targets(values: unknown[]): TargetKind[] {
    const targets: TargetKind[] = [];
    for (const value of values) {
      const target = this._targets.check(value);
      if (target !== undefined && !targets.includes(target)) {
        targets.push(target);
      }
    }

    return targets;
  }

  private localRepos(values: unknown[]): LocalRepoDto[] {
    const repos: LocalRepoDto[] = [];
    for (const value of values) {
      const repo = this.localRepo(value);
      if (repo !== undefined) {
        repos.push(repo);
      }
    }

    return repos;
  }

  private localRepo(value: unknown): LocalRepoDto | undefined {
    if (typeof value !== "object" || value === null || !("id" in value) || !("label" in value)) {
      return undefined;
    }

    const { id, label } = value;
    if (typeof id !== "string" || id === "" || typeof label !== "string") {
      return undefined;
    }

    return { id, label };
  }
}
