import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type AskStreamerInterface from "../../src/ask/AskStreamerInterface";
import type EventSinkInterface from "../../src/ask/EventSinkInterface";

/** Records each request and answers with one delta carrying its name, then `done`. */
export default class AskStreamer implements AskStreamerInterface {
  public readonly requests: AskRequestDto[] = [];

  public constructor(private readonly _name: string) {}

  public async stream(request: AskRequestDto, sink: EventSinkInterface): Promise<void> {
    this.requests.push(request);
    sink.send({ type: "delta", text: this._name });
    sink.send({ type: "done" });
    await Promise.resolve();
  }
}
