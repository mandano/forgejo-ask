import type { IncomingMessage, ServerResponse } from "node:http";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type QuestionDto from "@forgejo-ask/shared/QuestionDto";
import type AskStreamerInterface from "../ask/AskStreamerInterface";
import type LoggerInterface from "../logging/LoggerInterface";
import type SessionCheckInterface from "../sessions/SessionCheckInterface";
import type AskBodyDecoder from "./AskBodyDecoder";
import type EndpointInterface from "./EndpointInterface";
import type JsonResponder from "./JsonResponder";
import type SessionIdPolicy from "./SessionIdPolicy";
import type SseEventFormatter from "./SseEventFormatter";
import SseKeepAlive from "./SseKeepAlive";
import SseResponseSink from "./SseResponseSink";

/**
 * `POST /v1/questions` and `POST /v1/sessions/{sessionId}/questions`: streams the answer as SSE, after a
 * `protocol` event with `AskProtocol.VERSION`, and with keep-alive comments while the answer is silent.
 * Closing the connection aborts the answer. A follow-up in another mode or with another model than
 * its session gets `400` before anything streams.
 */
export default class AskEndpoint implements EndpointInterface {
  public constructor(
    private readonly _decoder: AskBodyDecoder<QuestionDto>,
    private readonly _sessionIds: SessionIdPolicy,
    private readonly _sessionChecks: SessionCheckInterface,
    private readonly _streamer: AskStreamerInterface,
    private readonly _formatter: SseEventFormatter,
    private readonly _json: JsonResponder,
    private readonly _logger: LoggerInterface,
  ) {}

  public async handle(
    request: IncomingMessage,
    response: ServerResponse,
    cors: Record<string, string>,
    params: ReadonlyMap<string, string>,
  ): Promise<void> {
    const sessionId = params.get("sessionId");
    if (sessionId !== undefined && !this._sessionIds.isValid(sessionId)) {
      this._json.send(response, 400, { error: "the session id must be a UUID" }, cors);
      return;
    }

    const decoded = await this._decoder.decode(request);
    if (!decoded.valid) {
      this._json.send(response, decoded.status, { error: decoded.error }, cors);
      return;
    }

    const ask: AskRequestDto = { ...decoded.request, sessionId };
    const mismatch = await this._sessionChecks.mismatch(ask);
    if (mismatch !== undefined) {
      this._json.send(response, 400, { error: mismatch }, cors);
      return;
    }

    const controller = new AbortController();
    response.on("close", () => controller.abort());

    response.writeHead(200, {
      ...cors,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    });
    response.flushHeaders();

    const protocol = this._formatter.format({ type: "protocol", version: AskProtocol.VERSION });
    response.write(protocol);

    const sink = new SseResponseSink(response, this._formatter);
    const keepAlive = new SseKeepAlive(response);
    const answer = this._streamer.stream(ask, sink, controller.signal);
    await keepAlive.during(answer);

    const outcome = controller.signal.aborted ? "aborted by client" : "answered";
    response.end();
    this._logger.info(`ask ${outcome}`, AskEndpoint.name);
  }
}
