import type AskMode from "@forgejo-ask/shared/AskMode";

/** What the settings popup holds when you save it. */
type SettingsInputDto = {
  backendUrl: string;
  /** Empty keeps the stored secret. */
  secret: string;
  defaultMode?: AskMode;
  repoMode?: AskMode;
  /** The id of the model for all repositories; missing for the backend's default. */
  defaultModel?: string;
  /** The id of the model for this repository; missing for the one for all repositories. */
  repoModel?: string;
  /** The local clone picked from several; missing for none, or when there was nothing to pick. */
  localRepoId?: string;
  /** Whether "Keep the fetched code" is ticked; missing when the popup didn't show it. */
  keepRepoCache?: boolean;
  /** Whether "Show the Ask about PR button" is ticked; missing for off. */
  showPageButton?: boolean;
  /** Whether "Show the Ask about file buttons" is ticked; missing for off. */
  showFileButtons?: boolean;
  /** Whether "Put the Ask button at the right end of the line" is ticked; missing for off. */
  lineButtonsAtEnd?: boolean;
};

export default SettingsInputDto;
