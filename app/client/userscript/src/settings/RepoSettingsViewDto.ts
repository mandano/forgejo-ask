import type AskMode from "@forgejo-ask/shared/AskMode";
import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";

/** The repository part of the settings popup. */
type RepoSettingsViewDto = {
  /** `owner/name`. */
  name: string;
  mode?: AskMode;
  /** The text of the "no mode set" choice, naming the mode it falls back to when that is known. */
  unsetModeLabel: string;
  /** The id of the model of a new thread in this repository; missing for the model for all repositories. */
  model?: string;
  /** The text of the "no model set" choice, naming the model it falls back to when that is known. */
  unsetModelLabel: string;
  /** The local clones to pick from; a picker is shown only for two or more. */
  localRepos: LocalRepoDto[];
  /** The clone a new checkout borrows from now. */
  localRepoId?: string;
  /** What happens with local clones, in words. */
  localRepoNote: string;
  /** Whether the backend's clone of the repository is kept after its last thread is resolved. */
  keepRepoCache: boolean;
  /**
   * How long a kept clone lasts, in words. Missing when the backend can't be reached or can't keep
   * clones; the keep and clear controls are hidden then.
   */
  repoCacheNote?: string;
};

export default RepoSettingsViewDto;
