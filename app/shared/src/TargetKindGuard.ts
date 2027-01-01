import type TargetKind from "./TargetKind";

/** Narrows an untrusted value to a `TargetKind`. */
export default class TargetKindGuard {
  public static readonly KINDS: readonly TargetKind[] = ["pr", "commit", "file"];

  public check(value: unknown): TargetKind | undefined {
    for (const kind of TargetKindGuard.KINDS) {
      if (kind === value) {
        return kind;
      }
    }

    return undefined;
  }
}
