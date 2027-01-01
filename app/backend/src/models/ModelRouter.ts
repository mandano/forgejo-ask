import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import type EventSinkInterface from "../ask/EventSinkInterface";

/** Hands each question to the streamer of its model; a request without one uses the backend's default model. */
export default class ModelRouter implements AskStreamerInterface {
  public constructor(
    private readonly _defaultModel: string,
    private readonly _streamers: ReadonlyMap<string, AskStreamerInterface>,
  ) {}

  public async stream(request: AskRequestDto, sink: EventSinkInterface, signal: AbortSignal): Promise<void> {
    const model = request.model ?? this._defaultModel;
    const streamer = this._streamers.get(model);
    if (streamer === undefined) {
      sink.send({ type: "error", message: `The backend has no model ${model}.` });
      return;
    }

    await streamer.stream(request, sink, signal);
  }
}
