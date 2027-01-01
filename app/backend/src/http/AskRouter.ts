import type { IncomingMessage, ServerResponse } from "node:http";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type CorsHeaders from "./CorsHeaders";
import type JsonResponder from "./JsonResponder";
import type RequestGuard from "./RequestGuard";
import type RouteTable from "./RouteTable";

/** Handles one HTTP request: origin check, preflight, route lookup (`404`/`405`), secret check, then the route's endpoint. */
export default class AskRouter {
  public constructor(
    private readonly _guard: RequestGuard,
    private readonly _cors: CorsHeaders,
    private readonly _json: JsonResponder,
    private readonly _routes: RouteTable,
  ) {}

  public async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const origin = request.headers.origin;
    const cors = this._cors.for(origin);

    if (!this._guard.isOriginAllowed(origin)) {
      this._json.send(response, 403, { error: "origin not allowed" }, cors);
      return;
    }

    if (request.method === "OPTIONS") {
      response.writeHead(204, cors);
      response.end();
      return;
    }

    const match = this._routes.find(request.method, request.url);
    if (match.kind === "not-found") {
      this._json.send(response, 404, { error: "not found" }, cors);
      return;
    }

    if (match.kind === "method-not-allowed") {
      const allow = match.allowed.join(", ");
      this._json.send(response, 405, { error: "method not allowed" }, { ...cors, Allow: allow });
      return;
    }

    const secret = request.headers[AskProtocol.SECRET_HEADER];
    if (!this._guard.isSecretValid(secret)) {
      this._json.send(response, 401, { error: "missing or wrong secret" }, cors);
      return;
    }

    await match.endpoint.handle(request, response, cors, match.params);
  }
}
