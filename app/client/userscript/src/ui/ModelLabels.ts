import type ModelOptionDto from "@forgejo-ask/shared/ModelOptionDto";
import type BackendOutage from "../backend/BackendOutage";
import type OutageLabels from "./OutageLabels";

/** How a model is named in the panel and the settings: always with where the data goes. */
export default class ModelLabels {
  /** No model is set, outside a pull request, where the backend isn't asked. */
  public static readonly UNASKED_DEFAULT = "default (set by the backend)";
  /** The backend answered but can't choose models, so it decides alone. */
  public static readonly BACKEND_DECIDES = "set by the backend";
  public static readonly SAME_AS_ABOVE = "same as above";

  public constructor(private readonly _outages: OutageLabels) {}

  public text(model: ModelOptionDto): string {
    return `${model.label} (${model.retention})`;
  }

  /** A model id the backend doesn't list (any more), named by its id alone. */
  public unlisted(id: string): string {
    return `${id} (not offered by the backend)`;
  }

  /**
   * Names the backend's default model as the default, so it is clear what an unset model sends. While the
   * backend didn't answer, the label says why (`outage`).
   */
  public defaultText(backendDefault: ModelOptionDto | undefined, backendKnown: boolean, outage: BackendOutage | undefined): string {
    if (backendDefault !== undefined) {
      return `${backendDefault.label} (${backendDefault.retention}, default)`;
    }

    if (backendKnown) {
      return ModelLabels.BACKEND_DECIDES;
    }

    const reason = this._outages.reason(outage);
    return `default (${reason})`;
  }

  /** The repository's unset model, naming the model it falls back to when that is known. */
  public sameAsAbove(inherited: ModelOptionDto | undefined): string {
    return inherited === undefined ? ModelLabels.SAME_AS_ABOVE : `${ModelLabels.SAME_AS_ABOVE} (${inherited.label}, ${inherited.retention})`;
  }
}
