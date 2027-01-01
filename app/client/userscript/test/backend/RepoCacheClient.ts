import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type BackendOutage from "../../src/backend/BackendOutage";
import type RepoCacheClientInterface from "../../src/backend/RepoCacheClientInterface";

/** Records the repositories it was asked to clear and answers `reply`. */
export default class RepoCacheClient implements RepoCacheClientInterface {
  public readonly cleared: string[] = [];
  public reply: CacheClearResultDto | BackendOutage = { deleted: 1, inUse: 0 };

  public async clear(repo: string): Promise<CacheClearResultDto | BackendOutage> {
    this.cleared.push(repo);
    return this.reply;
  }
}
