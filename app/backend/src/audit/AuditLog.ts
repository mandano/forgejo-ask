import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import type LoggerInterface from "../logging/LoggerInterface";
import type AuditLineFormatter from "./AuditLineFormatter";
import type AuditLogInterface from "./AuditLogInterface";
import type AuditOutcome from "./AuditOutcome";

/**
 * Writes the audit lines to the backend's log (`FORGEJO_ASK_AUDIT=on`). The questions are numbered
 * from 1 since the start, because the lines of questions answered at the same time mix.
 */
export default class AuditLog implements AuditLogInterface {
  private _count = 0;

  public constructor(
    private readonly _logger: LoggerInterface,
    private readonly _lines: AuditLineFormatter,
  ) {}

  public begin(request: AskRequestDto, mode: AskMode): number {
    this._count++;
    const id = this._count;
    const target = this._lines.target(request, mode);
    this.write(id, target);
    const sizes = this._lines.sizes(request);
    this.write(id, sizes);
    return id;
  }

  public toolCall(id: number, call: ToolCallDto): void {
    const line = this._lines.toolCall(call);
    this.write(id, line);
  }

  public end(id: number, outcome: AuditOutcome): void {
    this.write(id, outcome);
  }

  private write(id: number, line: string): void {
    this._logger.info(`question ${id}: ${line}`, AuditLog.name);
  }
}
