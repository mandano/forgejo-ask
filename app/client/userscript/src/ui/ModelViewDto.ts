import type ModelChoiceDto from "./ModelChoiceDto";

/** Which model answers the open thread: a picker before the first question, a fixed label afterwards. */
type ModelViewDto = {
  /** The models that can answer in the thread's mode; fewer than two show only `label`. */
  options: ModelChoiceDto[];
  /** The id of the model the next question uses; missing when the backend's default applies. */
  selected?: string;
  /** The selected model in words, with where the data goes. */
  label: string;
};

export default ModelViewDto;
