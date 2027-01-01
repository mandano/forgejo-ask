import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type TargetDto from "@forgejo-ask/shared/TargetDto";

/** Writes the context of a question about one kind of target as tagged text. */
export default interface TargetContextFormatterInterface<T extends TargetDto> {
  /** Everything the model needs to know about the target: its description, the file and line, and the diff or file text. */
  context(request: AskRequestDto, target: T): string;

  /** Only which file and line the question is about, for a follow-up in a session that already has the context. */
  targetTags(request: AskRequestDto, target: T): string;
}
