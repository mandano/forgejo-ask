import type RepoCacheRecordDto from "./RepoCacheRecordDto";

/** Narrows a parsed repo cache record; anything else counts as no record. */
export default class RepoCacheRecordGuard {
  public check(value: unknown): RepoCacheRecordDto | undefined {
    if (typeof value !== "object" || value === null) {
      return undefined;
    }

    if (!("repo" in value) || !("keep" in value) || !("lastUsedAt" in value)) {
      return undefined;
    }

    const { repo, keep, lastUsedAt } = value;
    if (typeof repo !== "string" || repo === "" || typeof keep !== "boolean" || typeof lastUsedAt !== "string") {
      return undefined;
    }

    return { repo, keep, lastUsedAt };
  }
}
