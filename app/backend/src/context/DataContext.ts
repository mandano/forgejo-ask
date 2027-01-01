import type BackendConfig from "../config/BackendConfig";
import type AppRuntime from "./AppRuntime";
import LocalRepoContext from "./LocalRepoContext";
import RepoContext from "./RepoContext";
import SessionContext from "./SessionContext";
import SystemContext from "./SystemContext";

/** Everything the backend keeps or reads on this machine. Each part is built once and shared. */
export default class DataContext {
  private _system: SystemContext | undefined;
  private _repo: RepoContext | undefined;
  private _local: LocalRepoContext | undefined;
  private _session: SessionContext | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
  ) {}

  public get system(): SystemContext {
    if (this._system === undefined) {
      this._system = new SystemContext(this._config, this._runtime);
    }

    return this._system;
  }

  public get repo(): RepoContext {
    if (this._repo === undefined) {
      this._repo = new RepoContext(this._config, this._runtime, this.system);
    }

    return this._repo;
  }

  public get local(): LocalRepoContext {
    if (this._local === undefined) {
      this._local = new LocalRepoContext(this._config, this._runtime, this.system);
    }

    return this._local;
  }

  public get session(): SessionContext {
    if (this._session === undefined) {
      this._session = new SessionContext(this._config, this._runtime, this.system, this.repo);
    }

    return this._session;
  }
}
