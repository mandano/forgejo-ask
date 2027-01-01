import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import type EventSinkInterface from "../ask/EventSinkInterface";
import type AuditLogInterface from "./AuditLogInterface";
import AuditSink from "./AuditSink";

/** Answers through another streamer and records each question in the audit log. */
export default class AuditingAskStreamer implements AskStreamerInterface {
  public constructor(
    private readonly _streamer: AskStreamerInterface,
    private readonly _log: AuditLogInterface,
    private readonly _defaultMode: AskMode,
  ) {}

  public async stream(request: AskRequestDto, sink: EventSinkInterface, signal: AbortSignal): Promise<void> {
    const mode = request.mode ?? this._defaultMode;
    const id = this._log.begin(request, mode);
    const audited = new AuditSink(sink, this._log, id);
    await this.streamToEnd(request, audited, signal, id);
  }

  private async streamToEnd(request: AskRequestDto, sink: AuditSink, signal: AbortSignal, id: number): Promise<void> {
    try {
      return await this._streamer.stream(request, sink, signal);
    } finally {
      const outcome = sink.outcome(signal);
      this._log.end(id, outcome);
    }
  }
}
