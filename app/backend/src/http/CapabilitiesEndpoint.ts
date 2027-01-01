import type { IncomingMessage, ServerResponse } from "node:http";
import type CapabilitiesDto from "@forgejo-ask/shared/CapabilitiesDto";
import type LocalRepoFinderInterface from "../local/LocalRepoFinderInterface";
import type BackendOfferDto from "./BackendOfferDto";
import type EndpointInterface from "./EndpointInterface";
import type JsonResponder from "./JsonResponder";
import type RepoPathParams from "./RepoPathParams";

/**
 * `GET /v1/repos/{owner}/{name}/capabilities`: the modes and models this backend allows (models by
 * id, label, retention and modes only), the local clones of the repository (by id and label only)
 * and how long a kept clone lasts. The reply isn't cached by the browser.
 */
export default class CapabilitiesEndpoint implements EndpointInterface {
  public constructor(
    private readonly _localRepos: LocalRepoFinderInterface,
    private readonly _repoParams: RepoPathParams,
    private readonly _json: JsonResponder,
    private readonly _offer: BackendOfferDto,
  ) {}

  public async handle(
    request: IncomingMessage,
    response: ServerResponse,
    cors: Record<string, string>,
    params: ReadonlyMap<string, string>,
  ): Promise<void> {
    const headers = { ...cors, "Cache-Control": "no-store" };
    const repo = this._repoParams.repo(params, request.url);
    if (!repo.valid) {
      this._json.send(response, 400, { error: repo.error }, headers);
      return;
    }

    const localRepos = await this._localRepos.find(repo.repo);
    const body: CapabilitiesDto = { ...this._offer, localRepos };
    this._json.send(response, 200, body, headers);
  }
}
