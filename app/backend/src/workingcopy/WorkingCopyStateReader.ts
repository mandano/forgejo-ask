import type TargetDto from "@forgejo-ask/shared/TargetDto";
import type TargetCommitLookup from "../git/TargetCommitLookup";
import type LocalGitReader from "./LocalGitReader";
import type WorkingCopyStateDto from "./WorkingCopyStateDto";

/**
 * Reads which commit and branch the working copy is on, which tracked files have uncommitted
 * changes, and the commit the question is about (for a PR, its head on Forgejo). Only reads: nothing in the folder changes. A command that
 * fails leaves its part out.
 */
export default class WorkingCopyStateReader {
  public static readonly MAX_CHANGED = 20;
  /** Fields before the path in `git status --porcelain=v2` entries: ordinary, renamed or copied, unmerged. */
  private static readonly PATH_FIELD: ReadonlyMap<string, number> = new Map([["1", 8], ["2", 9], ["u", 10]]);

  public constructor(
    private readonly _git: LocalGitReader,
    private readonly _targets: TargetCommitLookup,
  ) {}

  public async read(folder: string, repo: string, target: TargetDto): Promise<WorkingCopyStateDto> {
    const head = await this.tryRun(folder, ["rev-parse", "--verify", "-q", "HEAD"]);
    const branch = await this.tryRun(folder, ["symbolic-ref", "--short", "-q", "HEAD"]);
    const status = await this.tryRun(folder, ["status", "--porcelain=v2", "-z", "--untracked-files=no", "--ignored=no"]);
    const changed = this.changedFiles(status ?? "");
    const targetCommit = await this._targets.sha(repo, target);

    const state: WorkingCopyStateDto = {
      targetKind: target.kind,
      changedFiles: changed.slice(0, WorkingCopyStateReader.MAX_CHANGED),
      moreChanged: changed.length > WorkingCopyStateReader.MAX_CHANGED,
    };
    if (head !== undefined && head !== "") {
      state.head = head;
    }
    if (branch !== undefined && branch !== "") {
      state.branch = branch;
    }
    if (targetCommit !== undefined) {
      state.targetCommit = targetCommit;
    }

    return state;
  }

  private changedFiles(status: string): string[] {
    const entries = status.split("\0");
    const paths: string[] = [];
    for (let index = 0; index < entries.length; index++) {
      const fields = (entries[index] ?? "").split(" ");
      const kind = fields[0] ?? "";
      const pathField = WorkingCopyStateReader.PATH_FIELD.get(kind);
      if (pathField === undefined) {
        continue;
      }

      paths.push(fields.slice(pathField).join(" "));
      if (kind === "2") {
        // A rename or copy is followed by the original path.
        index++;
      }
    }

    return paths;
  }

  private async tryRun(folder: string, args: string[]): Promise<string | undefined> {
    try {
      return await this._git.run(folder, args);
    } catch {
      return undefined;
    }
  }
}
