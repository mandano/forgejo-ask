import type WorkingCopyStateDto from "../../src/workingcopy/WorkingCopyStateDto";

export default class CreateWorkingCopyState {
  public static readonly HEAD = "1".repeat(40);
  public static readonly TARGET_COMMIT = "2".repeat(40);

  public run(overrides: Partial<WorkingCopyStateDto> = {}): WorkingCopyStateDto {
    return {
      head: CreateWorkingCopyState.HEAD,
      branch: "feature/greeting",
      changedFiles: [],
      moreChanged: false,
      targetKind: "pr",
      targetCommit: CreateWorkingCopyState.TARGET_COMMIT,
      ...overrides,
    };
  }
}
