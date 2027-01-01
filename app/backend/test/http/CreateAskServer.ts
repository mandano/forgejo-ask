import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type QuestionDto from "@forgejo-ask/shared/QuestionDto";
import AskStreamer from "../../src/ask/AskStreamer";
import ErrorEventFactory from "../../src/ask/ErrorEventFactory";
import PromptBuilder from "../../src/ask/PromptBuilder";
import AskBodyDecoder from "../../src/http/AskBodyDecoder";
import AskEndpoint from "../../src/http/AskEndpoint";
import AskRouter from "../../src/http/AskRouter";
import AskServer from "../../src/http/AskServer";
import type BackendOfferDto from "../../src/http/BackendOfferDto";
import BodyReader from "../../src/http/BodyReader";
import CacheEndpoint from "../../src/http/CacheEndpoint";
import CapabilitiesEndpoint from "../../src/http/CapabilitiesEndpoint";
import ClientProtocolValidator from "../../src/http/ClientProtocolValidator";
import CorsHeaders from "../../src/http/CorsHeaders";
import JsonParser from "../../src/http/JsonParser";
import JsonResponder from "../../src/http/JsonResponder";
import RepoCacheEndpoint from "../../src/http/RepoCacheEndpoint";
import RepoNamePolicy from "../../src/http/RepoNamePolicy";
import RepoPathParams from "../../src/http/RepoPathParams";
import ReportedOriginPolicy from "../../src/http/ReportedOriginPolicy";
import RequestGuard from "../../src/http/RequestGuard";
import ResolveEndpoint from "../../src/http/ResolveEndpoint";
import RouteTable from "../../src/http/RouteTable";
import SessionIdPolicy from "../../src/http/SessionIdPolicy";
import SseEventFormatter from "../../src/http/SseEventFormatter";
import type Answerer from "../ask/Answerer";
import CreateContextFormatter from "../ask/CreateContextFormatter";
import RepoCacheClearer from "../cache/RepoCacheClearer";
import LocalRepoFinder from "../local/LocalRepoFinder";
import Logger from "../logging/Logger";
import SessionCheck from "../sessions/SessionCheck";
import SessionCleaner from "../sessions/SessionCleaner";
import CreateAskRequestValidator from "./CreateAskRequestValidator";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

/** Wires the real HTTP stack around answerer, session cleaner, local repo finder, session check and cache clearer doubles, the way `HttpContext` does. */
export default class CreateAskServer {
  public static readonly SECRET = "0123456789abcdef";
  public static readonly ORIGIN = "http://localhost:3000";
  public static readonly REPO_CACHE_DAYS = 14;
  public static readonly OFFER: BackendOfferDto = {
    modes: ["diff", "checkout"],
    defaultMode: "checkout",
    targets: ["pr", "commit", "file"],
    models: [
      { id: CreateAskRequestValidator.DEFAULT_MODEL, label: "Opus", retention: "Anthropic API", modes: ["diff", "checkout"] },
      { id: CreateAskRequestValidator.LOCAL_MODEL, label: "Qwen", retention: "local, nothing leaves this machine", modes: ["diff"] },
    ],
    defaultModel: CreateAskRequestValidator.DEFAULT_MODEL,
    repoCacheDays: CreateAskServer.REPO_CACHE_DAYS,
  };

  public run(
    answerer: Answerer,
    logger = new Logger(),
    cleaner = new SessionCleaner(),
    localRepos = new LocalRepoFinder(),
    sessionChecks = new SessionCheck(),
    cacheClearer = new RepoCacheClearer(),
  ): AskServer {
    const sessionIds = new SessionIdPolicy();
    const instances = new CreateForgejoInstances().run();
    const repoNames = new RepoNamePolicy();
    const json = new JsonResponder();
    const formatter = new CreateContextFormatter().run();
    const streamer = new AskStreamer(new PromptBuilder(formatter), answerer, new ErrorEventFactory(logger));
    const askValidator = new CreateAskRequestValidator().run();
    const versionedValidator = new ClientProtocolValidator<QuestionDto>(AskProtocol.VERSION, askValidator);
    const askDecoder = new AskBodyDecoder<QuestionDto>(new BodyReader(10_000), new JsonParser(), versionedValidator);
    const ask = new AskEndpoint(askDecoder, sessionIds, sessionChecks, streamer, new SseEventFormatter(), json, logger);
    const resolve = new ResolveEndpoint(sessionIds, cleaner, json, logger);
    const repoParams = new RepoPathParams(repoNames, new ReportedOriginPolicy(instances.origins), instances);
    const capabilities = new CapabilitiesEndpoint(localRepos, repoParams, json, CreateAskServer.OFFER);
    const repoCache = new RepoCacheEndpoint(cacheClearer, repoParams, json, logger);
    const cache = new CacheEndpoint(cacheClearer, json, logger);
    const routes = new RouteTable([
      { method: "POST", path: AskProtocol.QUESTIONS_PATH, endpoint: ask },
      { method: "POST", path: AskProtocol.SESSION_QUESTIONS_PATH, endpoint: ask },
      { method: "DELETE", path: AskProtocol.SESSION_PATH, endpoint: resolve },
      { method: "GET", path: AskProtocol.CAPABILITIES_PATH, endpoint: capabilities },
      { method: "DELETE", path: AskProtocol.REPO_CACHE_PATH, endpoint: repoCache },
      { method: "DELETE", path: AskProtocol.CACHE_PATH, endpoint: cache },
    ]);
    const guard = new RequestGuard(CreateAskServer.SECRET, instances.origins);
    const router = new AskRouter(guard, new CorsHeaders(instances.origins), json, routes);
    return new AskServer(router, logger);
  }
}
