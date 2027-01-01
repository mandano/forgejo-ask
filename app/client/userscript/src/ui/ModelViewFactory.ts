import type ThreadModels from "../app/ThreadModels";
import type ThreadModes from "../app/ThreadModes";
import type ThreadSession from "../threads/ThreadSession";
import type ModelChoiceDto from "./ModelChoiceDto";
import type ModelLabels from "./ModelLabels";
import type ModelViewDto from "./ModelViewDto";

/**
 * The model part of the panel: before the first question, the models that can answer in the
 * thread's mode, with the one the next question would use selected; afterwards the thread's model.
 * Each is named with where the data goes.
 */
export default class ModelViewFactory {
  public constructor(
    private readonly _modes: ThreadModes,
    private readonly _models: ThreadModels,
    private readonly _labels: ModelLabels,
  ) {}

  public create(session: ThreadSession): ModelViewDto {
    const mode = this._modes.modeFor(session.mode);
    // Stored turns are complete pairs, so any stored turn means an answer exists.
    const hasAnswer = session.thread.turns.length > 0;
    const selected = this._models.modelFor(session.model, hasAnswer, mode);
    const options: ModelChoiceDto[] = [];
    if (session.canChooseMode) {
      for (const model of this._models.offered(mode)) {
        const label = this._labels.text(model);
        options.push({ id: model.id, label });
      }
    }

    const view: ModelViewDto = { options, label: this.label(selected) };
    if (selected !== undefined) {
      view.selected = selected;
    }

    return view;
  }

  private label(selected: string | undefined): string {
    if (selected !== undefined) {
      const model = this._models.find(selected);
      return model === undefined ? this._labels.unlisted(selected) : this._labels.text(model);
    }

    // An older thread, or a backend that can't choose models: the backend's default applies.
    const defaultId = this._models.defaultModel;
    const backendDefault = defaultId === undefined ? undefined : this._models.find(defaultId);
    return this._labels.defaultText(backendDefault, this._models.isKnown, this._modes.outage);
  }
}
