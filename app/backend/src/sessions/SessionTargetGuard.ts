import type RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import type SessionTargetDto from "./SessionTargetDto";

/**
 * Reads the target of a parsed session file. Records from before commit and file questions have none, only a PR
 * number in `pr`, and are read as PR records. Anything malformed counts as no target.
 */
export default class SessionTargetGuard {
  public constructor(private readonly _refKinds: RefKindGuard) {}

  public check(record: object): SessionTargetDto | undefined {
    const target: unknown = Reflect.get(record, "target");
    if (target === undefined) {
      return this.legacy(record);
    }

    if (typeof target !== "object" || target === null || !("kind" in target)) {
      return undefined;
    }

    return this.target(target);
  }

  private legacy(record: object): SessionTargetDto | undefined {
    const pr: unknown = Reflect.get(record, "pr");
    return typeof pr === "number" ? { kind: "pr", pr } : undefined;
  }

  private target(target: object): SessionTargetDto | undefined {
    const kind: unknown = Reflect.get(target, "kind");
    if (kind === "pr") {
      return this.legacy(target);
    }

    if (kind === "commit") {
      const sha: unknown = Reflect.get(target, "sha");
      return typeof sha === "string" && sha !== "" ? { kind, sha } : undefined;
    }

    if (kind === "file") {
      return this.file(target);
    }

    return undefined;
  }

  private file(target: object): SessionTargetDto | undefined {
    const rawRefKind: unknown = Reflect.get(target, "refKind");
    const refKind = this._refKinds.check(rawRefKind);
    const ref: unknown = Reflect.get(target, "ref");
    if (refKind === undefined || typeof ref !== "string" || ref === "") {
      return undefined;
    }

    return { kind: "file", refKind, ref };
  }
}
