/**
 * Builds a valid `POST /v1/questions` body about PR 1 as plain JSON-like data; override fields per
 * test. `legacy` builds it as clients before commit and file questions did, without `target`.
 */
export default class CreateAskBody {
  public static readonly COMMIT_SHA = "23c0722a1b2c3d4e5f60718293a4b5c6d7e8f901";

  public run(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      question: "Why is this needed?",
      repo: "spike/demo",
      target: { kind: "pr", pr: 1, title: "Configurable greeting", description: "Makes the greeting configurable." },
      filePath: "src/Greeter.ts",
      line: { side: "right", number: 3 },
      hunk: "@@ -1,2 +1,3 @@\n a\n+b\n c",
      diff: "diff --git a/src/Greeter.ts b/src/Greeter.ts\n",
      diffTrimmed: false,
      history: [],
      ...overrides,
    };
  }

  /** A question about line 3 of `src/Greeter.ts` in commit `COMMIT_SHA`. */
  public commit(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return this.run({
      target: { kind: "commit", sha: CreateAskBody.COMMIT_SHA, title: "Refactor math helpers", message: "Splits add and sub." },
      ...overrides,
    });
  }

  /** A question about line 3 of `src/Greeter.ts` on branch `feat/x` at `COMMIT_SHA`, with the file's text and no diff. */
  public file(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return this.run({
      target: {
        kind: "file",
        refKind: "branch",
        ref: "feat/x",
        sha: CreateAskBody.COMMIT_SHA,
        text: { text: "a\nb\nc\n", firstLine: 1, trimmed: false },
      },
      hunk: undefined,
      diff: undefined,
      diffTrimmed: undefined,
      ...overrides,
    });
  }

  public legacy(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return this.run({
      target: undefined,
      pr: 1,
      prTitle: "Configurable greeting",
      prDescription: "Makes the greeting configurable.",
      ...overrides,
    });
  }
}
