import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";
import type ModelOptionDto from "@forgejo-ask/shared/ModelOptionDto";

/**
 * A backend reply that allows `diff` and `checkout`, defaulting to `checkout`. It lists no models,
 * as a backend that can't choose them; `withModels` adds `opus` (default, both modes) and `local` (`diff` only).
 */
export default class CreateCapabilities {
  public static readonly CLONE_A = "a".repeat(32);
  public static readonly CLONE_B = "b".repeat(32);
  public static readonly OPUS: ModelOptionDto = { id: "opus", label: "Opus", retention: "Anthropic API", modes: ["diff", "checkout"] };
  public static readonly LOCAL: ModelOptionDto = { id: "local", label: "Qwen", retention: "local, nothing leaves this machine", modes: ["diff"] };

  public run(overrides: Partial<CapabilitiesDto> = {}): CapabilitiesDto {
    return { modes: ["diff", "checkout"], defaultMode: "checkout", targets: ["pr", "commit", "file"], localRepos: [], models: [], ...overrides };
  }

  public withModels(overrides: Partial<CapabilitiesDto> = {}): CapabilitiesDto {
    return this.run({ models: [CreateCapabilities.OPUS, CreateCapabilities.LOCAL], defaultModel: "opus", ...overrides });
  }

  public clone(id: string, label = `projects/${id.slice(0, 1)}`): LocalRepoDto {
    return { id, label };
  }
}
