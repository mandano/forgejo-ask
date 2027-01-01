import CommitContextLoader from "../../src/request/CommitContextLoader";
import DiffPreambleRemover from "../../src/diff/DiffPreambleRemover";
import UnifiedDiffParser from "../../src/diff/UnifiedDiffParser";
import type HttpGetInterface from "../../src/forgejo/HttpGetInterface";

/** A loader for commit `23c0722…` of `spike/p11`, with the real parsers and the given HTTP double. */
export default class CreateCommitContextLoader {
  public static readonly SHA = "23c072256a73d2843b3f915a9aa19aca3071a605";

  public run(http: HttpGetInterface): CommitContextLoader {
    const location = { kind: "commit" as const, owner: "spike", repo: "p11", sha: CreateCommitContextLoader.SHA };
    const message = { title: "Refactor math helpers", message: "Split add and clamp." };
    return new CommitContextLoader(http, new DiffPreambleRemover(), new UnifiedDiffParser(), location, message);
  }
}
