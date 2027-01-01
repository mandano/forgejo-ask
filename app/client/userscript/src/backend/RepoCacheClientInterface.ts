import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type BackendOutage from "./BackendOutage";

export default interface RepoCacheClientInterface {
  /** Asks the backend to delete the cached clone of `owner/name`; else why it couldn't be asked or failed. */
  clear(repo: string): Promise<CacheClearResultDto | BackendOutage>;
}
