import type RepoSettingsViewDto from "../../src/settings/RepoSettingsViewDto";
import type SettingsViewDto from "../../src/settings/SettingsViewDto";

/** A settings view with a secret set and a repository part, with the given fields replaced. */
export default class CreateSettingsView {
  public run(overrides: Partial<SettingsViewDto> = {}): SettingsViewDto {
    return {
      backendUrl: "http://127.0.0.1:8787",
      secretSet: true,
      unsetModeLabel: "checkout (default)",
      modes: [
        { mode: "diff", label: "only the diff" },
        { mode: "checkout", label: "checkout" },
      ],
      unsetModelLabel: "Opus (Anthropic API, default)",
      models: [
        { id: "opus", label: "Opus (Anthropic API)" },
        { id: "local", label: "Qwen (local, nothing leaves this machine), not for checkout" },
      ],
      showPageButton: false,
      showFileButtons: false,
      lineButtonsAtEnd: false,
      repo: this.repo(),
      ...overrides,
    };
  }

  public repo(overrides: Partial<RepoSettingsViewDto> = {}): RepoSettingsViewDto {
    return {
      name: "spike/demo",
      unsetModeLabel: "same as above (checkout)",
      unsetModelLabel: "same as above (Opus, Anthropic API)",
      localRepos: [],
      localRepoNote: "none found",
      keepRepoCache: false,
      ...overrides,
    };
  }
}
