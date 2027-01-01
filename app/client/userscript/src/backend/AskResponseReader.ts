import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type AskListenerInterface from "./AskListenerInterface";
import type ProtocolVersionCheck from "./ProtocolVersionCheck";
import type SseParser from "./SseParser";
import type TransportListenerInterface from "./TransportListenerInterface";

/**
 * Turns one questions response into stream events. A non-200 body is a JSON `{ error }`.
 * Guarantees the listener one final `done` or `error`. The `protocol` event isn't forwarded: a version
 * other than the userscript's ends the stream with an error and aborts `_stop`, so the answer isn't paid for.
 */
export default class AskResponseReader implements TransportListenerInterface {
  public static readonly DETAILS_HINT = "For the request and the full response, see the Network tab of the browser's developer tools.";

  private _status = 0;
  private _buffer = "";
  private _finished = false;

  public constructor(
    private readonly _parser: SseParser,
    private readonly _listener: AskListenerInterface,
    private readonly _versions: ProtocolVersionCheck,
    private readonly _stop: AbortController,
  ) {}

  public onStatus(status: number): void {
    this._status = status;
  }

  public onText(text: string): void {
    this._buffer += text;
    if (this._status !== 200) {
      return;
    }

    const result = this._parser.parse(this._buffer);
    this._buffer = result.rest;
    for (const event of result.events) {
      if (event.type === "protocol") {
        this.checkProtocol(event.version);
      } else {
        this.forward(event);
      }
    }
  }

  /** Call after the transport is done. */
  public finish(): void {
    if (this._finished) {
      return;
    }

    if (this._status === 200) {
      this.fail("The backend closed the connection before the answer was complete.");
      return;
    }

    const message = this.errorMessage();
    this.fail(message);
  }

  /** Call when the transport could not get any response. */
  public unreachable(url: string): void {
    this.fail(`Could not reach the backend at ${url}. Is it running? (npm run start:backend)`);
  }

  private checkProtocol(version: number): void {
    const mismatch = this._versions.mismatch(version);
    if (mismatch === undefined) {
      return;
    }

    this.fail(mismatch);
    this._stop.abort();
  }

  private forward(event: StreamEventDto): void {
    if (this._finished) {
      return;
    }

    // `session` arrives before the answer, so only `done` and `error` end the stream.
    if (event.type === "done" || event.type === "error") {
      this._finished = true;
    }
    this._listener.onEvent(event);
  }

  private fail(message: string): void {
    this.forward({ type: "error", message });
  }

  private errorMessage(): string {
    const detail = this.errorDetail();
    if (this._status === 401) {
      return "The backend rejected the secret. Set it with the gear icon in this panel.";
    }

    const answer = `The backend answered ${this._status}${detail === "" ? "" : `: ${detail}`}`;
    return `${answer}. ${AskResponseReader.DETAILS_HINT}`;
  }

  private errorDetail(): string {
    const json = this.tryParse(this._buffer);
    if (typeof json === "object" && json !== null && "error" in json && typeof json.error === "string") {
      return json.error;
    }

    return "";
  }

  private tryParse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
