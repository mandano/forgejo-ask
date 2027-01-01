import type TargetKind from "@forgejo-ask/shared/TargetKind";
import type WorkingCopyStateDto from "./WorkingCopyStateDto";

/** How the state names the commit a question is about, and what may differ from it. */
type TargetWording = {
  commit: string;
  subject: string;
  content: string;
};

/** Describes the working copy's state for the agent, compared with the commit the question is about. */
export default class WorkingCopyStateFormatter {
  private static readonly WORDING: Readonly<Record<TargetKind, TargetWording>> = {
    pr: { commit: "the PR head commit", subject: "the pull request", content: "the pull request's diff" },
    commit: { commit: "the commit asked about", subject: "the commit", content: "the commit's diff" },
    file: { commit: "the commit the file is shown at", subject: "that commit", content: "the file as shown" },
  };

  public format(state: WorkingCopyStateDto): string {
    const wording = WorkingCopyStateFormatter.WORDING[state.targetKind];
    const lines = [this.position(state), this.comparison(state, wording), this.changes(state, wording)];
    return `<working_copy>\n${lines.join("\n")}\n</working_copy>`;
  }

  private position(state: WorkingCopyStateDto): string {
    const branch = state.branch === undefined ? "a detached HEAD" : `branch ${state.branch}`;
    const commit = state.head === undefined ? "no commit yet" : `commit ${state.head}`;
    return `The reviewer's local working copy is on ${branch}, at ${commit}.`;
  }

  private comparison(state: WorkingCopyStateDto, wording: TargetWording): string {
    const commit = this.capitalized(wording.commit);
    if (state.targetCommit === undefined) {
      return `${commit} could not be looked up, so the working copy may differ from ${wording.subject}.`;
    }

    if (state.targetCommit === state.head) {
      return `That is ${wording.commit} (${state.targetCommit}).`;
    }

    return `${commit} is ${state.targetCommit}, so the files may differ from ${wording.content}.`;
  }

  private changes(state: WorkingCopyStateDto, wording: TargetWording): string {
    if (state.changedFiles.length === 0) {
      return "No tracked file has uncommitted changes.";
    }

    const more = state.moreChanged ? ", and more" : "";
    return `These tracked files have uncommitted changes that ${wording.subject} doesn't contain: ${state.changedFiles.join(", ")}${more}.`;
  }

  private capitalized(text: string): string {
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
  }
}
