import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModelCatalog from "../models/ModelCatalog";
import type ModelEntryDto from "../models/ModelEntryDto";
import type ModelModes from "../models/ModelModes";
import InvalidFieldError from "./InvalidFieldError";

/**
 * The model of a question: one the backend owner listed, able to answer in the question's mode. A
 * question without one gets the default model, or the first listed model that can answer in the
 * mode when the default can't (an older client, or a thread from before models could be chosen,
 * while the default is a non-Claude model). So everything after the validator, the session records
 * included, knows which model answers.
 */
export default class ModelChoicePolicy {
  public constructor(
    private readonly _catalog: ModelCatalog,
    private readonly _modes: ModelModes,
    private readonly _defaultMode: AskMode,
  ) {}

  /** The id of the model that answers; throws `InvalidFieldError` for an unknown model or one that can't answer in the mode. */
  public resolve(value: unknown, mode: AskMode | undefined): string {
    const effectiveMode = mode ?? this._defaultMode;
    const entry = value === undefined || value === null ? this.fallback(effectiveMode) : this.listed(value);
    if (!this._modes.serves(entry, effectiveMode)) {
      throw new InvalidFieldError(`model ${entry.id} can't answer in mode ${effectiveMode}; pick a model whose modes list it`);
    }

    return entry.id;
  }

  /** The default model, unless it can't answer in the mode; then the first listed model that can. */
  private fallback(mode: AskMode): ModelEntryDto {
    const defaultEntry = this._catalog.defaultEntry;
    if (this._modes.serves(defaultEntry, mode)) {
      return defaultEntry;
    }

    for (const entry of this._catalog.entries) {
      if (this._modes.serves(entry, mode)) {
        return entry;
      }
    }

    return defaultEntry;
  }

  private listed(value: unknown): ModelEntryDto {
    const entry = typeof value === "string" ? this._catalog.find(value) : undefined;
    if (entry === undefined) {
      throw new InvalidFieldError("model must be the id of a model from GET /v1/repos/{owner}/{name}/capabilities");
    }

    return entry;
  }
}
