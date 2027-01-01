import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type EventSinkInterface from "../ask/EventSinkInterface";
import type AuditLogInterface from "./AuditLogInterface";
import type AuditOutcome from "./AuditOutcome";

/** Passes one question's events on to the browser, and records its tool calls and how it ended. */
export default class AuditSink implements EventSinkInterface {
  private _outcome: AuditOutcome | undefined;

  public constructor(
    private readonly _sink: EventSinkInterface,
    private readonly _log: AuditLogInterface,
    private readonly _id: number,
  ) {}

  /** How the question ended. An aborted one sends no last event, and neither does a streamer that throws. */
  public outcome(signal: AbortSignal): AuditOutcome {
    if (this._outcome !== undefined) {
      return this._outcome;
    }

    return signal.aborted ? "aborted" : "failed";
  }

  public send(event: StreamEventDto): void {
    if (event.type === "tool") {
      this._log.toolCall(this._id, event.call);
    } else if (event.type === "done") {
      this._outcome = "done";
    } else if (event.type === "error") {
      this._outcome = "failed";
    }

    this._sink.send(event);
  }
}
