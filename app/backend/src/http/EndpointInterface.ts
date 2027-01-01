import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Handles one checked request (origin and secret are fine); `cors` goes on every reply. `params`
 * holds the decoded path parameters of the route, such as `sessionId`.
 */
export default interface EndpointInterface {
  handle(
    request: IncomingMessage,
    response: ServerResponse,
    cors: Record<string, string>,
    params: ReadonlyMap<string, string>,
  ): Promise<void>;
}
