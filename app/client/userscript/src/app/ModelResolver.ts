import type AskMode from "@forgejo-ask/shared/AskMode";
import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";

/**
 * The model of a thread that has no answer yet: the first of the thread's pick, the repository's
 * and the global setting that the backend lists for the mode, else the backend's default, else
 * the first model that can answer in the mode. While the backend is unknown, the first setting is
 * taken as it is. Undefined when nothing fits: the request then names no model.
 */
export default class ModelResolver {
  /** `candidates` in order of precedence; `mode` undefined means the backend's default mode. */
  public resolve(candidates: (string | undefined)[], mode: AskMode | undefined, capabilities: CapabilitiesDto | undefined): string | undefined {
    if (capabilities === undefined) {
      return this.first(candidates);
    }

    const effective = mode ?? capabilities.defaultMode;
    for (const candidate of [...candidates, capabilities.defaultModel]) {
      if (candidate !== undefined && this.serves(capabilities, candidate, effective)) {
        return candidate;
      }
    }

    for (const model of capabilities.models) {
      if (model.modes.includes(effective)) {
        return model.id;
      }
    }

    return undefined;
  }

  private first(candidates: (string | undefined)[]): string | undefined {
    for (const candidate of candidates) {
      if (candidate !== undefined) {
        return candidate;
      }
    }

    return undefined;
  }

  private serves(capabilities: CapabilitiesDto, id: string, mode: AskMode): boolean {
    for (const model of capabilities.models) {
      if (model.id === id) {
        return model.modes.includes(mode);
      }
    }

    return false;
  }
}
