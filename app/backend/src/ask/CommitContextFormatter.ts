import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type CommitTargetDto from "@forgejo-ask/shared/CommitTargetDto";
import type DiffContextFormatter from "./DiffContextFormatter";
import type TargetContextFormatterInterface from "./TargetContextFormatterInterface";

/** Writes the context of a question about a single commit (sha, title, message, target, hunk, diff) as tagged text. */
export default class CommitContextFormatter implements TargetContextFormatterInterface<CommitTargetDto> {
  private static readonly WHOLE = "the whole commit";
  private static readonly FILE_DIFF_NOTE = "The commit's diff was too large; only the diff of this file is included.";
  private static readonly COMMIT_DIFF_NOTE =
    "The commit's diff was too large; only the files that fit are included, in diff order.";

  public constructor(private readonly _diff: DiffContextFormatter) {}

  public context(request: AskRequestDto, target: CommitTargetDto): string {
    const targetTags = this.targetTags(request);
    const diff = this._diff.hunkAndDiff(request, CommitContextFormatter.FILE_DIFF_NOTE, CommitContextFormatter.COMMIT_DIFF_NOTE);
    const parts = [
      `<commit>${target.sha}</commit>`,
      `<commit_title>${target.title}</commit_title>`,
      `<commit_message>\n${target.message}\n</commit_message>`,
      targetTags,
      ...diff,
    ];

    return parts.join("\n");
  }

  public targetTags(request: AskRequestDto): string {
    return this._diff.targetTags(request, CommitContextFormatter.WHOLE);
  }
}
