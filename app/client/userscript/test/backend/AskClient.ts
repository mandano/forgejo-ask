import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type AskClientInterface from "../../src/backend/AskClientInterface";
import type AskListenerInterface from "../../src/backend/AskListenerInterface";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";

/**
 * Records requests and replays fixed events. With `hold`, it waits until `release()` so a test
 * can act while an answer is still streaming. Reports `SENT` as the request of every question.
 */
export default class AskClient implements AskClientInterface {
  public static readonly SENT: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/v1/questions", headers: {}, body: "{}" };

  public readonly requests: AskRequestDto[] = [];
  public readonly signals: AbortSignal[] = [];
  private _release: (() => void) | undefined;

  public constructor(
    private readonly _events: StreamEventDto[],
    private readonly _hold = false,
  ) {}

  public async ask(request: AskRequestDto, listener: AskListenerInterface, signal: AbortSignal): Promise<void> {
    this.requests.push(request);
    this.signals.push(signal);
    listener.onRequest(AskClient.SENT);
    if (this._hold) {
      await new Promise<void>((resolve) => this.hold(resolve));
    }

    for (const event of this._events) {
      if (signal.aborted) {
        return;
      }
      listener.onEvent(event);
    }
  }

  public release(): void {
    this._release?.();
  }

  private hold(resolve: () => void): void {
    this._release = resolve;
  }
}
