import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import type DiffContextFormatter from "./DiffContextFormatter";
import type TargetContextFormatterInterface from "./TargetContextFormatterInterface";

/** Writes the PR context of a question (title, description, target, hunk, diff) as tagged text. */
export default class PrContextFormatter implements TargetContextFormatterInterface<PrTargetDto> {
  private static readonly WHOLE = "the whole pull request";
  private static readonly FILE_DIFF_NOTE = "The PR diff was too large; only the diff of this file is included.";
  private static readonly PR_DIFF_NOTE =
    "The PR diff was too large; only the files that fit are included, in diff order.";

  public constructor(private readonly _diff: DiffContextFormatter) {}

  public context(request: AskRequestDto, target: PrTargetDto): string {
    const targetTags = this.targetTags(request);
    const diff = this._diff.hunkAndDiff(request, PrContextFormatter.FILE_DIFF_NOTE, PrContextFormatter.PR_DIFF_NOTE);
    const parts = [
      `<pr_title>${target.title}</pr_title>`,
      `<pr_description>\n${target.description}\n</pr_description>`,
      targetTags,
      ...diff,
    ];

    return parts.join("\n");
  }

  public targetTags(request: AskRequestDto): string {
    return this._diff.targetTags(request, PrContextFormatter.WHOLE);
  }
}
