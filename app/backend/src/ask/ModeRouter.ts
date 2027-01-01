import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AskStreamerInterface from "./AskStreamerInterface";
import type EventSinkInterface from "./EventSinkInterface";

/** Hands each question to the streamer of its mode; a request without one uses the backend default. */
export default class ModeRouter implements AskStreamerInterface {
  public constructor(
    private readonly _defaultMode: AskMode,
    private readonly _streamers: ReadonlyMap<AskMode, AskStreamerInterface>,
  ) {}

  public async stream(request: AskRequestDto, sink: EventSinkInterface, signal: AbortSignal): Promise<void> {
    const mode = request.mode ?? this._defaultMode;
    const streamer = this._streamers.get(mode);
    if (streamer === undefined) {
      sink.send({ type: "error", message: `The backend has no ${mode} mode.` });
      return;
    }

    await streamer.stream(request, sink, signal);
  }
}
