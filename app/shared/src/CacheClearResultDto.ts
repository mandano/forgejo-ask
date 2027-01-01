/** Reply of `DELETE /v1/repos/{owner}/{name}/cache` and `DELETE /v1/cache`. */
type CacheClearResultDto = {
  /** Cached clones deleted now. */
  deleted: number;
  /**
   * Cached clones an open thread still reads. They are no longer kept: each is deleted when the
   * last thread on its repository is resolved.
   */
  inUse: number;
};

export default CacheClearResultDto;
