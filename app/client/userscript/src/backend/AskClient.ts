import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type SettingsStoreInterface from "../settings/SettingsStoreInterface";
import type AskClientInterface from "./AskClientInterface";
import type AskListenerInterface from "./AskListenerInterface";
import AskResponseReader from "./AskResponseReader";
import type ProtocolVersionCheck from "./ProtocolVersionCheck";
import type QuestionBodyBuilder from "./QuestionBodyBuilder";
import type SseParser from "./SseParser";
import type StreamingTransportInterface from "./StreamingTransportInterface";
import type TransportRequestDto from "./TransportRequestDto";

/**
 * Sends one question to the local backend (`POST /v1/questions`, or `POST /v1/sessions/{id}/questions`
 * for a follow-up in an agent session) and streams the answer to a listener.
 */
export default class AskClient implements AskClientInterface {
  public constructor(
    private readonly _settings: SettingsStoreInterface,
    private readonly _transport: StreamingTransportInterface,
    private readonly _parser: SseParser,
    private readonly _bodies: QuestionBodyBuilder,
    private readonly _versions: ProtocolVersionCheck,
  ) {}

  public async ask(request: AskRequestDto, listener: AskListenerInterface, signal: AbortSignal): Promise<void> {
    const settings = this._settings.load();
    if (settings.secret === "") {
      listener.onEvent({ type: "error", message: "Set the backend secret first, with the gear icon in this panel." });
      return;
    }

    // The session id goes into the path only; the backend rejects it in the body.
    const { sessionId, ...question } = request;
    const path = sessionId === undefined ? AskProtocol.QUESTIONS_PATH.fill() : AskProtocol.SESSION_QUESTIONS_PATH.fill({ sessionId });
    const body = this._bodies.build(question);
    const transportRequest: TransportRequestDto = {
      method: "POST",
      url: `${settings.backendUrl}${path}`,
      headers: { "Content-Type": "application/json", [AskProtocol.SECRET_HEADER]: settings.secret },
      body,
    };
    // The reader aborts `stop` when the backend speaks another protocol version.
    const stop = new AbortController();
    const reader = new AskResponseReader(this._parser, listener, this._versions, stop);
    const postSignal = AbortSignal.any([signal, stop.signal]);

    listener.onRequest(transportRequest);
    const reached = await this.tryPost(transportRequest, reader, postSignal);
    if (postSignal.aborted) {
      return;
    }

    if (!reached) {
      reader.unreachable(settings.backendUrl);
      return;
    }

    reader.finish();
  }

  private async tryPost(request: TransportRequestDto, reader: AskResponseReader, signal: AbortSignal): Promise<boolean> {
    try {
      await this._transport.send(request, reader, signal);
      return true;
    } catch {
      return false;
    }
  }
}
