import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type BackendOutage from "../backend/BackendOutage";
import type OutageLabels from "../ui/OutageLabels";

/** Says in words what clearing a repository's cached code did. */
export default class RepoCacheClearNote {
  /** Follows the reason the backend didn't do it, such as "The backend rejected the secret". */
  public static readonly NOT_CLEARED = ", so nothing was cleared.";
  public static readonly IN_USE = "An open thread still reads the cached code. It is deleted when you resolve the last thread on this repository.";
  public static readonly DELETED = "Deleted the cached code of this repository.";
  public static readonly NOTHING = "The backend had no cached code of this repository.";

  public constructor(private readonly _outages: OutageLabels) {}

  public text(result: CacheClearResultDto | BackendOutage): string {
    if (typeof result === "string") {
      const sentence = this._outages.sentence(result);
      return `${sentence}${RepoCacheClearNote.NOT_CLEARED}`;
    }

    if (result.inUse > 0) {
      return RepoCacheClearNote.IN_USE;
    }

    return result.deleted > 0 ? RepoCacheClearNote.DELETED : RepoCacheClearNote.NOTHING;
  }
}
