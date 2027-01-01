import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type CommitTargetDto from "@forgejo-ask/shared/CommitTargetDto";
import type FileTargetDto from "@forgejo-ask/shared/FileTargetDto";
import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import type RefKind from "@forgejo-ask/shared/RefKind";

export default class CreateAskRequest {
  public run(overrides: Partial<AskRequestDto> = {}): AskRequestDto {
    return {
      question: "Why is this needed?",
      repo: "http://localhost:3000/spike/demo",
      target: this.prTarget(1),
      filePath: "src/Greeter.ts",
      line: { side: "right", number: 3 },
      hunk: "@@ -1,2 +1,3 @@\n a\n+b\n c",
      diff: "diff --git a/src/Greeter.ts b/src/Greeter.ts",
      diffTrimmed: false,
      history: [],
      ...overrides,
    };
  }

  public prTarget(pr: number): PrTargetDto {
    return { kind: "pr", pr, title: "Configurable greeting", description: "Makes the greeting configurable." };
  }

  public commitTarget(sha: string): CommitTargetDto {
    return { kind: "commit", sha, title: "Refactor math helpers", message: "Splits add and sub." };
  }

  public fileTarget(sha: string, refKind: RefKind = "branch", ref = "feat/x"): FileTargetDto {
    return { kind: "file", refKind, ref, sha };
  }
}
