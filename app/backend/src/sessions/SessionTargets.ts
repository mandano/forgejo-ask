import type TargetDto from "@forgejo-ask/shared/TargetDto";
import type SessionTargetDto from "./SessionTargetDto";

/** Turns a question's target into the identity a session record keeps, and compares two of them. */
export default class SessionTargets {
  public of(target: TargetDto): SessionTargetDto {
    switch (target.kind) {
      case "pr":
        return { kind: "pr", pr: target.pr };
      case "commit":
        return { kind: "commit", sha: target.sha };
      case "file":
        return { kind: "file", refKind: target.refKind, ref: target.ref };
    }
  }

  public same(first: SessionTargetDto, second: SessionTargetDto): boolean {
    const firstKey = this.key(first);
    const secondKey = this.key(second);
    return firstKey === secondKey;
  }

  /** Ref names and shas contain no `:` (git forbids it), so the keys of different targets never collide. */
  private key(target: SessionTargetDto): string {
    switch (target.kind) {
      case "pr":
        return `pr:${target.pr}`;
      case "commit":
        return `commit:${target.sha}`;
      case "file":
        return `file:${target.refKind}:${target.ref}`;
    }
  }
}
