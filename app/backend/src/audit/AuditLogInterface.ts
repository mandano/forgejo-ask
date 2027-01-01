import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import type AuditOutcome from "./AuditOutcome";

/** Records what each question is about and did, never the text of a question, diff, file or answer. */
export default interface AuditLogInterface {
  /** Records a question that is about to be answered; returns the number its other lines carry. */
  begin(request: AskRequestDto, mode: AskMode): number;
  toolCall(id: number, call: ToolCallDto): void;
  end(id: number, outcome: AuditOutcome): void;
}
