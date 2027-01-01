import RepoCacheClearer from "../cache/RepoCacheClearer";
import RepoCacheExpiry from "../cache/RepoCacheExpiry";
import RepoCacheExpiryJob from "../cache/RepoCacheExpiryJob";
import type BackendConfig from "../config/BackendConfig";
import type AppRuntime from "./AppRuntime";
import type DataContext from "./DataContext";

/** Kept repository clones: deleted on request, or once unused for `FORGEJO_ASK_REPO_CACHE_DAYS`. */
export default class CacheContext {
  private _clearer: RepoCacheClearer | undefined;
  private _expiryJob: RepoCacheExpiryJob | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _data: DataContext,
  ) {}

  public get clearer(): RepoCacheClearer {
    if (this._clearer === undefined) {
      const data = this._data;
      this._clearer = new RepoCacheClearer(data.session.registry, data.repo.repos, data.repo.index, data.system.lock);
    }

    return this._clearer;
  }

  public get expiryJob(): RepoCacheExpiryJob {
    if (this._expiryJob === undefined) {
      const data = this._data;
      const runtime = this._runtime;
      const expiry = new RepoCacheExpiry(data.session.registry, data.repo.repos, data.repo.index, data.system.lock, runtime.clock, this._config.repoCacheDays);
      this._expiryJob = new RepoCacheExpiryJob(expiry, runtime.logger);
    }

    return this._expiryJob;
  }
}
