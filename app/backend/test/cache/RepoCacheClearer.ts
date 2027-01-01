import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type RepoCacheClearerInterface from "../../src/cache/RepoCacheClearerInterface";

/** Records the repositories it was asked to clear (`*` for all); answers a fixed result or fails. */
export default class RepoCacheClearer implements RepoCacheClearerInterface {
  public readonly cleared: string[] = [];

  public constructor(
    private readonly _result: CacheClearResultDto = { deleted: 1, inUse: 0 },
    private readonly _failure?: Error,
  ) {}

  public async clear(repo: string): Promise<CacheClearResultDto> {
    this.cleared.push(repo);
    return this.answer();
  }

  public async clearAll(): Promise<CacheClearResultDto> {
    this.cleared.push("*");
    return this.answer();
  }

  private answer(): CacheClearResultDto {
    if (this._failure !== undefined) {
      throw this._failure;
    }

    return this._result;
  }
}
