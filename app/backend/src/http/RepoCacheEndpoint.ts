import type { IncomingMessage, ServerResponse } from "node:http";
import type CacheClearResultDto from "@forgejo-ask/shared/CacheClearResultDto";
import type RepoCacheClearerInterface from "../cache/RepoCacheClearerInterface";
import type LoggerInterface from "../logging/LoggerInterface";
import type EndpointInterface from "./EndpointInterface";
import type JsonResponder from "./JsonResponder";
import type RepoPathParams from "./RepoPathParams";

/**
 * `DELETE /v1/repos/{owner}/{name}/cache`: deletes the repository's cached clone unless an open
 * session reads it. Answers a `CacheClearResultDto`, also when nothing was cached; 500 when deleting failed.
 */
export default class RepoCacheEndpoint implements EndpointInterface {
  public constructor(
    private readonly _clearer: RepoCacheClearerInterface,
    private readonly _repoParams: RepoPathParams,
    private readonly _json: JsonResponder,
    private readonly _logger: LoggerInterface,
  ) {}

  public async handle(
    request: IncomingMessage,
    response: ServerResponse,
    cors: Record<string, string>,
    params: ReadonlyMap<string, string>,
  ): Promise<void> {
    const repo = this._repoParams.repo(params, request.url);
    if (!repo.valid) {
      this._json.send(response, 400, { error: repo.error }, cors);
      return;
    }

    const result = await this.tryClear(repo.repo);
    if (result === undefined) {
      this._json.send(response, 500, { error: "could not clear the cache; try again" }, cors);
      return;
    }

    this._json.send(response, 200, result, cors);
    this._logger.info(`repository cache cleared: ${result.deleted} deleted, ${result.inUse} in use`, RepoCacheEndpoint.name);
  }

  private async tryClear(repo: string): Promise<CacheClearResultDto | undefined> {
    try {
      return await this._clearer.clear(repo);
    } catch (error) {
      const name = error instanceof Error ? error.name : typeof error;
      this._logger.error(`clearing the repository cache failed with ${name}`, RepoCacheEndpoint.name);
      return undefined;
    }
  }
}
