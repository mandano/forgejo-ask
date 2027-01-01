import type AskMode from "@forgejo-ask/shared/AskMode";

type AskSettingsDto = {
  backendUrl: string;
  /** Shared secret for the backend; kept in the userscript manager's storage, never in the source. */
  secret: string;
  /** The mode of a new thread when its repository sets none; missing for the backend's default. */
  defaultMode?: AskMode;
  /** The id of the backend's model for a new thread when its repository sets none; missing for the backend's default. */
  defaultModel?: string;
  /** Whether a diff gets the "Ask about PR" or "Ask about commit" button; missing for off. */
  showPageButton?: boolean;
  /** Whether each file header of a diff gets an "Ask about file" button; missing for off. */
  showFileButtons?: boolean;
  /** Whether a line's Ask button is at the right end of the line; missing for the left of the code. */
  lineButtonsAtEnd?: boolean;
};

export default AskSettingsDto;
