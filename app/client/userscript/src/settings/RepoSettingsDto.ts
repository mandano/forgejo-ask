import type AskMode from "@forgejo-ask/shared/AskMode";

/** Settings for one repository, in the userscript manager's storage. Never a path. */
type RepoSettingsDto = {
  /** The mode of a new thread in this repository; missing for the global default. */
  mode?: AskMode;
  /** The id of the backend's model for a new thread in this repository; missing for the global default. */
  model?: string;
  /** The id of the backend's local clone to borrow objects from, from `GET /v1/repos/{owner}/{name}/capabilities`. */
  localRepoId?: string;
  /** `true` to keep the backend's clone of the repository after its last thread is resolved; missing for no. */
  keepRepoCache?: true;
};

export default RepoSettingsDto;
