import http from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import FakeAnswer from "./FakeAnswer";
import FakeScriptReader from "./FakeScriptReader";
import FakeToolCalls from "./FakeToolCalls";
import type RecordedRequestDto from "./RecordedRequestDto";
import StreamEventText from "./StreamEventText";

/**
 * Stands in for the Claude Messages API, so no run needs a key or makes a billed call. It answers
 * `POST /v1/messages` with the fake answer, streamed when the body asks for it. A streamed
 * request that offers tools gets the fake tool calls first. It records every request, which the
 * specs read from `GET /__requests` (they run in other processes). `PUT /__script` replaces the
 * answer and the tool calls from then on, for the showcase's screenshots.
 */
export default class FakeMessagesApi {
  public static readonly REQUESTS_PATH = "/__requests";
  public static readonly SCRIPT_PATH = "/__script";
  private readonly _requests: RecordedRequestDto[] = [];
  private readonly _scriptReader = new FakeScriptReader();
  private readonly _server: http.Server;

  public constructor(
    private _answer: FakeAnswer,
    private _toolCalls: FakeToolCalls,
    private readonly _deltaDelayMs: number,
  ) {
    this._server = http.createServer((request, response) => this.handle(request, response));
  }

  public get isListening(): boolean {
    return this._server.listening;
  }

  public get requests(): RecordedRequestDto[] {
    return [...this._requests];
  }

  /** Listens on 127.0.0.1 and returns the port (0 picks a free one). */
  public async start(port: number): Promise<number> {
    const server = this._server;
    await new Promise<void>(function (resolve, reject) {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
    const address = server.address();
    if (address === null || typeof address === "string") {
      throw new Error("The fake Messages API has no TCP address");
    }

    return address.port;
  }

  public async stop(): Promise<void> {
    const server = this._server;
    server.closeAllConnections();
    await new Promise<void>(function (resolve) {
      server.close(function () {
        resolve();
      });
    });
  }

  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    if (request.method === "GET" && request.url === FakeMessagesApi.REQUESTS_PATH) {
      this.sendJson(response, this._requests);
      return;
    }

    const text = await this.readBody(request);
    const body = this.parse(text);
    if (request.method === "PUT" && request.url === FakeMessagesApi.SCRIPT_PATH) {
      this.followScript(body, response);
      return;
    }

    this._requests.push({ method: request.method ?? "", url: request.url ?? "", headers: request.headers, body });
    const isMessages = request.method === "POST" && request.url !== undefined && request.url.startsWith("/v1/messages");
    if (!isMessages) {
      response.writeHead(404);
      response.end();
      return;
    }

    const model = String(this.field(body, "model"));
    if (this.field(body, "stream") === true) {
      const events = this._toolCalls.areDue(body) ? this._toolCalls.events(model) : this._answer.events(model);
      await this.stream(response, events);
      return;
    }

    const message = this._answer.message(model, this._answer.text);
    this.sendJson(response, message);
  }

  private followScript(body: unknown, response: ServerResponse): void {
    const script = this._scriptReader.read(body);
    if (script === undefined) {
      response.writeHead(400);
      response.end();
      return;
    }

    const answer = new FakeAnswer([script.answer]);
    this._answer = answer;
    this._toolCalls = new FakeToolCalls(answer, new StreamEventText(), script.calls);
    response.writeHead(204);
    response.end();
  }

  private async stream(response: ServerResponse, events: string[]): Promise<void> {
    response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
    for (const event of events) {
      response.write(event);
      await sleep(this._deltaDelayMs);
    }

    response.end();
  }

  private sendJson(response: ServerResponse, value: unknown): void {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify(value));
  }

  private async readBody(request: IncomingMessage): Promise<string> {
    let text = "";
    for await (const chunk of request) {
      text += String(chunk);
    }

    return text;
  }

  private parse(text: string): unknown {
    if (text === "") {
      return undefined;
    }

    return this.tryParse(text);
  }

  private tryParse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  private field(body: unknown, key: string): unknown {
    if (typeof body !== "object" || body === null || !(key in body)) {
      return undefined;
    }

    return Reflect.get(body, key);
  }
}
