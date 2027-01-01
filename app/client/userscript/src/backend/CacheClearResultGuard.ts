import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";

/** Narrows a cache clearing reply; counts must be whole numbers of zero or more. */
export default class CacheClearResultGuard {
  public check(value: unknown): CacheClearResultDto | undefined {
    if (typeof value !== "object" || value === null || !("deleted" in value) || !("inUse" in value)) {
      return undefined;
    }

    const { deleted, inUse } = value;
    if (!this.isCount(deleted) || !this.isCount(inUse)) {
      return undefined;
    }

    return { deleted, inUse };
  }

  private isCount(value: unknown): value is number {
    return typeof value === "number" && Number.isInteger(value) && value >= 0;
  }
}
