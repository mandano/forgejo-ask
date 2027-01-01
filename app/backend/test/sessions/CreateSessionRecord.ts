import type CheckoutSessionRecordDto from "../../src/sessions/CheckoutSessionRecordDto";

export default class CreateSessionRecord {
  public static readonly SESSION_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

  public run(overrides: Partial<CheckoutSessionRecordDto> = {}): CheckoutSessionRecordDto {
    return {
      sessionId: CreateSessionRecord.SESSION_ID,
      mode: "checkout",
      repo: "http://localhost:3000/spike/demo",
      target: { kind: "pr", pr: 1 },
      sha: "abc123",
      worktree: "/data/worktrees/w1",
      ...overrides,
    };
  }

  /** The same checkout record as written before commit and file questions: no target, only the PR number in `pr`. */
  public legacy(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      sessionId: CreateSessionRecord.SESSION_ID,
      mode: "checkout",
      repo: "http://localhost:3000/spike/demo",
      pr: 1,
      sha: "abc123",
      worktree: "/data/worktrees/w1",
      ...overrides,
    };
  }
}
