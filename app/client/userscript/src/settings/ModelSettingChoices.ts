import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModelOptionDto from "@forgejo-ask/shared/ModelOptionDto";
import type ModeLabels from "../ui/ModeLabels";
import type ModelChoiceDto from "../ui/ModelChoiceDto";
import type ModelLabels from "../ui/ModelLabels";

/**
 * The models the settings popup offers: every model the backend lists, named with where the data
 * goes and the enabled modes it can't answer in. A saved model the backend doesn't list stays
 * pickable, marked, so opening and saving the popup doesn't drop it unnoticed. While the backend
 * is unknown, only the saved models are listed, by id.
 */
export default class ModelSettingChoices {
  public constructor(
    private readonly _modelLabels: ModelLabels,
    private readonly _modeLabels: ModeLabels,
  ) {}

  public build(offered: ModelOptionDto[] | undefined, enabled: AskMode[] | undefined, saved: (string | undefined)[]): ModelChoiceDto[] {
    const choices: ModelChoiceDto[] = [];
    for (const model of offered ?? []) {
      const label = this.offeredLabel(model, enabled ?? []);
      choices.push({ id: model.id, label });
    }

    for (const id of saved) {
      if (id !== undefined && !this.contains(choices, id)) {
        const label = offered === undefined ? id : this._modelLabels.unlisted(id);
        choices.push({ id, label });
      }
    }

    return choices;
  }

  private offeredLabel(model: ModelOptionDto, enabled: AskMode[]): string {
    const text = this._modelLabels.text(model);
    const excluded: string[] = [];
    for (const mode of enabled) {
      if (!model.modes.includes(mode)) {
        const modeText = this._modeLabels.text(mode);
        excluded.push(modeText);
      }
    }

    return excluded.length === 0 ? text : `${text}, not for ${excluded.join(", ")}`;
  }

  private contains(choices: ModelChoiceDto[], id: string): boolean {
    for (const choice of choices) {
      if (choice.id === id) {
        return true;
      }
    }

    return false;
  }
}
