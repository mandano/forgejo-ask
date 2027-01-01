import type { IncomingMessage, ServerResponse } from "node:http";
import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type RepoCacheClearerInterface from "../cache/RepoCacheClearerInterface";
import type LoggerInterface from "../logging/LoggerInterface";
import type EndpointInterface from "./EndpointInterface";
import type JsonResponder from "./JsonResponder";

/**
 * `DELETE /v1/cache`: deletes every cached clone that no open session reads. Answers a
 * `CacheClearResultDto`; 500 when deleting failed.
 */
export default class CacheEndpoint implements EndpointInterface {
  public constructor(
    private readonly _clearer: RepoCacheClearerInterface,
    private readonly _json: JsonResponder,
    private readonly _logger: LoggerInterface,
  ) {}

  public async handle(_request: IncomingMessage, response: ServerResponse, cors: Record<string, string>): Promise<void> {
    const result = await this.tryClearAll();
    if (result === undefined) {
      this._json.send(response, 500, { error: "could not clear the cache; try again" }, cors);
      return;
    }

    this._json.send(response, 200, result, cors);
    this._logger.info(`cache cleared: ${result.deleted} deleted, ${result.inUse} in use`, CacheEndpoint.name);
  }

  private async tryClearAll(): Promise<CacheClearResultDto | undefined> {
    try {
      return await this._clearer.clearAll();
    } catch (error) {
      const name = error instanceof Error ? error.name : typeof error;
      this._logger.error(`clearing the cache failed with ${name}`, CacheEndpoint.name);
      return undefined;
    }
  }
}
