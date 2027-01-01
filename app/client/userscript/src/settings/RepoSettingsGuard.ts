import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type RepoSettingsDto from "./RepoSettingsDto";

/** Narrows stored repository settings; a field of the wrong type is dropped. */
export default class RepoSettingsGuard {
  public constructor(private readonly _modes: AskModeGuard) {}

  public check(value: unknown): RepoSettingsDto {
    const settings: RepoSettingsDto = {};
    if (typeof value !== "object" || value === null) {
      return settings;
    }

    const mode = "mode" in value ? this._modes.check(value.mode) : undefined;
    if (mode !== undefined) {
      settings.mode = mode;
    }

    if ("model" in value && typeof value.model === "string" && value.model !== "") {
      settings.model = value.model;
    }

    if ("localRepoId" in value && typeof value.localRepoId === "string" && value.localRepoId !== "") {
      settings.localRepoId = value.localRepoId;
    }

    if ("keepRepoCache" in value && value.keepRepoCache === true) {
      settings.keepRepoCache = true;
    }

    return settings;
  }
}
