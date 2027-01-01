import type FileLocationDto from "../../src/forgejo/FileLocationDto";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";

/** The file view of `CreateFileViewPage`: `src/lib/math.ts` on branch `feat/x`. */
export default class CreateFileLocation {
  public static readonly RAW_URL = `/spike/p11/raw/commit/${CreateFileViewPage.SHA}/src/lib/math.ts`;

  public run(overrides: Partial<FileLocationDto> = {}): FileLocationDto {
    return {
      kind: "file",
      owner: "spike",
      repo: "p11",
      refKind: "branch",
      ref: "feat/x",
      sha: CreateFileViewPage.SHA,
      path: "src/lib/math.ts",
      ...overrides,
    };
  }
}
