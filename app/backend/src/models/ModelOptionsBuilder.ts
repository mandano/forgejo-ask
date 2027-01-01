import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModelOptionDto from "@forgejo-ask/shared/ModelOptionDto";
import type ModelCatalog from "./ModelCatalog";
import type ModelModes from "./ModelModes";

/** The models as the browser sees them: id, label, retention and modes. Never a provider URL or key variable. */
export default class ModelOptionsBuilder {
  public constructor(private readonly _modes: ModelModes) {}

  public build(catalog: ModelCatalog, enabled: readonly AskMode[]): ModelOptionDto[] {
    const options: ModelOptionDto[] = [];
    for (const entry of catalog.entries) {
      const modes = this._modes.of(entry, enabled);
      options.push({ id: entry.id, label: entry.label, retention: entry.retention, modes });
    }

    return options;
  }
}
