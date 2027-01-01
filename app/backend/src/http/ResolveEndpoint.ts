import type { IncomingMessage, ServerResponse } from "node:http";
import type LoggerInterface from "../logging/LoggerInterface";
import type SessionCleanerInterface from "../sessions/SessionCleanerInterface";
import type EndpointInterface from "./EndpointInterface";
import type JsonResponder from "./JsonResponder";
import type SessionIdPolicy from "./SessionIdPolicy";

/**
 * `DELETE /v1/sessions/{sessionId}`: deletes an agent session's transcript, record and (unused) worktree.
 * 204 also for unknown sessions, so the browser can retry safely; 500 when deleting failed.
 */
export default class ResolveEndpoint implements EndpointInterface {
  public constructor(
    private readonly _sessionIds: SessionIdPolicy,
    private readonly _cleaner: SessionCleanerInterface,
    private readonly _json: JsonResponder,
    private readonly _logger: LoggerInterface,
  ) {}

  public async handle(
    _request: IncomingMessage,
    response: ServerResponse,
    cors: Record<string, string>,
    params: ReadonlyMap<string, string>,
  ): Promise<void> {
    const sessionId = params.get("sessionId");
    if (sessionId === undefined || !this._sessionIds.isValid(sessionId)) {
      this._json.send(response, 400, { error: "the session id must be a UUID" }, cors);
      return;
    }

    const cleaned = await this.tryClean(sessionId);
    if (!cleaned) {
      this._json.send(response, 500, { error: "could not delete the session; try again" }, cors);
      return;
    }

    response.writeHead(204, cors);
    response.end();
    this._logger.info("session resolved", ResolveEndpoint.name);
  }

  private async tryClean(sessionId: string): Promise<boolean> {
    try {
      await this._cleaner.clean(sessionId);
      return true;
    } catch (error) {
      const name = error instanceof Error ? error.name : typeof error;
      this._logger.error(`resolve failed with ${name}`, ResolveEndpoint.name);
      return false;
    }
  }
}
