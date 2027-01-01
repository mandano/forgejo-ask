import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type CommitTargetDto from "@forgejo-ask/shared/CommitTargetDto";
import type FileTargetDto from "@forgejo-ask/shared/FileTargetDto";
import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import type TargetContextFormatterInterface from "./TargetContextFormatterInterface";

/** Writes a question's context with the formatter of its target's kind. */
export default class ContextFormatter {
  public constructor(
    private readonly _pr: TargetContextFormatterInterface<PrTargetDto>,
    private readonly _commit: TargetContextFormatterInterface<CommitTargetDto>,
    private readonly _file: TargetContextFormatterInterface<FileTargetDto>,
  ) {}

  public context(request: AskRequestDto): string {
    const target = request.target;
    switch (target.kind) {
      case "pr":
        return this._pr.context(request, target);
      case "commit":
        return this._commit.context(request, target);
      case "file":
        return this._file.context(request, target);
    }
  }

  /** Only which file and line the question is about. */
  public targetTags(request: AskRequestDto): string {
    const target = request.target;
    switch (target.kind) {
      case "pr":
        return this._pr.targetTags(request, target);
      case "commit":
        return this._commit.targetTags(request, target);
      case "file":
        return this._file.targetTags(request, target);
    }
  }
}
