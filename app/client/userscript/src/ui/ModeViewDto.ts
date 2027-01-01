import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModeOptionDto from "./ModeOptionDto";

/** What the agent of the open thread can read: a picker before the first question, a fixed label afterwards. */
type ModeViewDto = {
  /** The modes to pick from; fewer than two show only `label`. */
  options: ModeOptionDto[];
  /** The mode the next question uses; missing for the backend's default. */
  selected?: AskMode;
  /** The selected mode in words. */
  label: string;
};

export default ModeViewDto;
