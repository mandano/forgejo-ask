import type AskMode from "./AskMode";
import type LocalRepoDto from "./LocalRepoDto";
import type ModelOptionDto from "./ModelOptionDto";
import type TargetKind from "./TargetKind";

/** Reply of `GET /v1/repos/{owner}/{name}/capabilities`: what the backend offers for that repository. */
type CapabilitiesDto = {
  /** The modes a request may ask for. */
  modes: AskMode[];
  /** The mode of a request that names none. */
  defaultMode: AskMode;
  /**
   * The kinds of target a question may be about. A backend from before commit and file questions sends none and
   * answers PR questions only; clients read that as `["pr"]`.
   */
  targets: TargetKind[];
  /** The models a request may ask for; empty from a backend that can't choose models. */
  models: ModelOptionDto[];
  /** The id of the model of a request that names none; missing from a backend that can't choose models. */
  defaultModel?: string;
  /** Local clones of the repository; empty when the backend scans no folders or found none. */
  localRepos: LocalRepoDto[];
  /**
   * Days after its last use that a kept repository clone is deleted (`FORGEJO_ASK_REPO_CACHE_DAYS`).
   * Missing from a backend that can't keep clones.
   */
  repoCacheDays?: number;
};

export default CapabilitiesDto;
