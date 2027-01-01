import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";
import type BackendConfig from "../config/BackendConfig";
import AskEndpoint from "../http/AskEndpoint";
import AskRouter from "../http/AskRouter";
import AskServer from "../http/AskServer";
import type BackendOfferDto from "../http/BackendOfferDto";
import CacheEndpoint from "../http/CacheEndpoint";
import CapabilitiesEndpoint from "../http/CapabilitiesEndpoint";
import CorsHeaders from "../http/CorsHeaders";
import JsonResponder from "../http/JsonResponder";
import RepoCacheEndpoint from "../http/RepoCacheEndpoint";
import RepoNamePolicy from "../http/RepoNamePolicy";
import RepoPathParams from "../http/RepoPathParams";
import ReportedOriginPolicy from "../http/ReportedOriginPolicy";
import RequestGuard from "../http/RequestGuard";
import ResolveEndpoint from "../http/ResolveEndpoint";
import RouteTable from "../http/RouteTable";
import SessionIdPolicy from "../http/SessionIdPolicy";
import SseEventFormatter from "../http/SseEventFormatter";
import ModelModes from "../models/ModelModes";
import ModelOptionsBuilder from "../models/ModelOptionsBuilder";
import SessionChecks from "../sessions/SessionChecks";
import SessionModeCheck from "../sessions/SessionModeCheck";
import SessionModelCheck from "../sessions/SessionModelCheck";
import SessionTargetCheck from "../sessions/SessionTargetCheck";
import type AppRuntime from "./AppRuntime";
import AskRequestContext from "./AskRequestContext";
import type CacheContext from "./CacheContext";
import type DataContext from "./DataContext";
import type ModesContext from "./ModesContext";

/** The HTTP API under `/v1`: its routes, the shared-secret and origin checks, and the server. */
export default class HttpContext {
  private _server: AskServer | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _data: DataContext,
    private readonly _modes: ModesContext,
    private readonly _cache: CacheContext,
  ) {}

  public get server(): AskServer {
    if (this._server === undefined) {
      const json = new JsonResponder();
      const routes = this.routes(json);
      const guard = new RequestGuard(this._config.secret, this._config.forgejo.origins);
      const cors = new CorsHeaders(this._config.forgejo.origins);
      const router = new AskRouter(guard, cors, json, routes);
      this._server = new AskServer(router, this._runtime.logger);
    }

    return this._server;
  }

  private routes(json: JsonResponder): RouteTable {
    const logger = this._runtime.logger;
    const sessionIds = new SessionIdPolicy();
    const ask = this.askEndpoint(json, sessionIds);
    const resolve = new ResolveEndpoint(sessionIds, this._data.session.cleaner, json, logger);
    const repoNames = new RepoNamePolicy();
    const forgejo = this._config.forgejo;
    const origins = new ReportedOriginPolicy(forgejo.origins);
    const repoParams = new RepoPathParams(repoNames, origins, forgejo);
    const offer = this.offer();
    const capabilities = new CapabilitiesEndpoint(this._data.local.finder, repoParams, json, offer);
    const repoCache = new RepoCacheEndpoint(this._cache.clearer, repoParams, json, logger);
    const cache = new CacheEndpoint(this._cache.clearer, json, logger);
    return new RouteTable([
      { method: "POST", path: AskProtocol.QUESTIONS_PATH, endpoint: ask },
      { method: "POST", path: AskProtocol.SESSION_QUESTIONS_PATH, endpoint: ask },
      { method: "DELETE", path: AskProtocol.SESSION_PATH, endpoint: resolve },
      { method: "GET", path: AskProtocol.CAPABILITIES_PATH, endpoint: capabilities },
      { method: "DELETE", path: AskProtocol.REPO_CACHE_PATH, endpoint: repoCache },
      { method: "DELETE", path: AskProtocol.CACHE_PATH, endpoint: cache },
    ]);
  }

  private askEndpoint(json: JsonResponder, sessionIds: SessionIdPolicy): AskEndpoint {
    const config = this._config;
    const session = this._data.session;
    const requests = new AskRequestContext(config);
    const decoder = requests.decoder();
    // A follow-up keeps its session's mode, model and target.
    const sessionChecks = new SessionChecks([
      new SessionModeCheck(session.registry, config.defaultMode),
      new SessionModelCheck(session.registry, config.defaultMode, config.models.defaultEntry.id),
      new SessionTargetCheck(session.registry, config.defaultMode, session.targets),
    ]);
    const events = new SseEventFormatter();
    return new AskEndpoint(decoder, sessionIds, sessionChecks, this._modes.streamer, events, json, this._runtime.logger);
  }

  /** Models by id, label, retention and modes only: no provider URL or key variable reaches the browser. */
  private offer(): BackendOfferDto {
    const config = this._config;
    const modelModes = new ModelModes();
    const optionsBuilder = new ModelOptionsBuilder(modelModes);
    const models = optionsBuilder.build(config.models, config.modes);
    return {
      modes: [...config.modes],
      defaultMode: config.defaultMode,
      targets: [...TargetKindGuard.KINDS],
      models,
      defaultModel: config.models.defaultEntry.id,
      repoCacheDays: config.repoCacheDays,
    };
  }
}
