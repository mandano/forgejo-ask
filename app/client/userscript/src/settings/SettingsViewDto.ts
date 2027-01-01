import type AskMode from "@forgejo-ask/shared/AskMode";
import type ModelChoiceDto from "../ui/ModelChoiceDto";
import type ModeOptionDto from "../ui/ModeOptionDto";
import type RepoSettingsViewDto from "./RepoSettingsViewDto";

/** What the settings popup shows when it opens. The secret itself is never shown. */
type SettingsViewDto = {
  backendUrl: string;
  secretSet: boolean;
  defaultMode?: AskMode;
  /** The text of the "no mode set" choice, naming the backend's default when it is known. */
  unsetModeLabel: string;
  /** Every mode this userscript knows, marked when the backend doesn't allow it. */
  modes: ModeOptionDto[];
  /** The id of the model for all repositories; missing for the backend's default. */
  defaultModel?: string;
  /** The text of the "no model set" choice, naming the backend's default when it is known. */
  unsetModelLabel: string;
  /** The backend's models, and saved ones it no longer lists, each with where the data goes. */
  models: ModelChoiceDto[];
  /** Whether a diff gets the "Ask about PR" or "Ask about commit" button. */
  showPageButton: boolean;
  /** Whether each file header of a diff gets an "Ask about file" button. */
  showFileButtons: boolean;
  /** Whether a line's Ask button is at the right end of the line instead of left of the code. */
  lineButtonsAtEnd: boolean;
  /** Missing outside a pull request page. */
  repo?: RepoSettingsViewDto;
};

export default SettingsViewDto;
