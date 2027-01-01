import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModelCatalog from "./ModelCatalog";
import type ModelModes from "./ModelModes";

/**
 * Checks at startup that every enabled mode has a model that can answer in it, and that a request
 * naming neither mode nor model can be answered: the default model must serve the default mode.
 */
export default class ModelModeCoverage {
  public constructor(private readonly _modes: ModelModes) {}

  public check(catalog: ModelCatalog, enabled: readonly AskMode[], defaultMode: AskMode): void {
    for (const mode of enabled) {
      this.checkMode(catalog, mode);
    }

    const entry = catalog.defaultEntry;
    if (!this._modes.serves(entry, defaultMode)) {
      throw new Error(`The default model "${entry.id}" can't answer in the default mode ${defaultMode}; set FORGEJO_ASK_DEFAULT_MODEL to an anthropic model or FORGEJO_ASK_MODE to diff`);
    }
  }

  private checkMode(catalog: ModelCatalog, mode: AskMode): void {
    for (const entry of catalog.entries) {
      if (this._modes.serves(entry, mode)) {
        return;
      }
    }

    throw new Error(`FORGEJO_ASK_MODES lists ${mode}, but no model in FORGEJO_ASK_MODELS can answer in it; add an anthropic model`);
  }
}
