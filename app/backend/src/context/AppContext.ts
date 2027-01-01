import type BackendConfig from "../config/BackendConfig";
import BuildVersion from "../config/BuildVersion";
import ModelCatalogSummary from "../models/ModelCatalogSummary";
import type AppRuntime from "./AppRuntime";
import CacheContext from "./CacheContext";
import DataContext from "./DataContext";
import HttpContext from "./HttpContext";
import ModesContext from "./ModesContext";

/**
 * The backend's object graph. Each part is built on first use and then shared, so a disabled mode
 * is never wired. `start()` builds the whole server before it listens, so a wiring error (such as a
 * model's missing key) stops the backend at startup instead of failing the first question.
 */
export default class AppContext {
  private static readonly EXPIRY_INTERVAL_MS = 60 * 60 * 1000;

  private _data: DataContext | undefined;
  private _modes: ModesContext | undefined;
  private _cache: CacheContext | undefined;
  private _http: HttpContext | undefined;
  private _expiryTimer: NodeJS.Timeout | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
  ) {}

  public get data(): DataContext {
    if (this._data === undefined) {
      this._data = new DataContext(this._config, this._runtime);
    }

    return this._data;
  }

  public get modes(): ModesContext {
    if (this._modes === undefined) {
      this._modes = new ModesContext(this._config, this._runtime, this.data);
    }

    return this._modes;
  }

  public get cache(): CacheContext {
    if (this._cache === undefined) {
      this._cache = new CacheContext(this._config, this._runtime, this.data);
    }

    return this._cache;
  }

  public get http(): HttpContext {
    if (this._http === undefined) {
      this._http = new HttpContext(this._config, this._runtime, this.data, this.modes, this.cache);
    }

    return this._http;
  }

  /** Listens, then deletes the sessions and clones that expired while the backend was down, and again every hour. */
  public async start(): Promise<number> {
    const port = await this.http.server.listen(this._config.port, this._config.host);
    this.report();
    await this.expire();
    this._expiryTimer = setInterval(() => void this.expire(), AppContext.EXPIRY_INTERVAL_MS);
    this._expiryTimer.unref();
    return port;
  }

  public async stop(): Promise<void> {
    clearInterval(this._expiryTimer);
    this._expiryTimer = undefined;
    await this._http?.server.close();
  }

  /** Sessions first: deleting one can leave a clone that no session reads any more, which the second sweep then finds. */
  private async expire(): Promise<void> {
    const sessionExpiry = this.data.session.expiryJob;
    await sessionExpiry.run();
    const cacheExpiry = this.cache.expiryJob;
    await cacheExpiry.run();
  }

  private report(): void {
    const config = this._config;
    const logger = this._runtime.logger;
    // Set by the container build; see infrastructure/containerfiles/backend/build.sh.
    const buildVersion = new BuildVersion(this._runtime.env);
    const versionText = buildVersion.describe();
    logger.info(versionText, "main");
    const origins = config.forgejo.origins.join(", ");
    logger.info(`modes ${config.modes.join(", ")} (default ${config.defaultMode}), allowed origins ${origins}`, "main");
    // Ids, providers and hosts only: never a key.
    const summary = new ModelCatalogSummary();
    const modelSummary = summary.describe(config.models);
    logger.info(modelSummary, "main");
    // The count only: local paths never appear in the log.
    logger.info(`searching ${config.localRoots.length} local root(s) for clones`, "main");
    if (config.audit) {
      logger.info("audit log on: targets, sizes, tool calls and outcomes", "main");
    }
  }
}
