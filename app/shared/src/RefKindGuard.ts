import type RefKind from "./RefKind";

/** Narrows an untrusted value to a `RefKind`. */
export default class RefKindGuard {
  public static readonly KINDS: readonly RefKind[] = ["branch", "tag", "commit"];

  public check(value: unknown): RefKind | undefined {
    for (const kind of RefKindGuard.KINDS) {
      if (kind === value) {
        return kind;
      }
    }

    return undefined;
  }
}
