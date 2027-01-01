import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";

export default interface RepoCacheClearerInterface {
  /** Clears the cached clone of one repository (`repo` is its key). */
  clear(repo: string): Promise<CacheClearResultDto>;
  /** Clears every cached clone. */
  clearAll(): Promise<CacheClearResultDto>;
}
