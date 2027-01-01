import type BackendConfig from "../config/BackendConfig";
import BorrowedFetch from "../git/BorrowedFetch";
import GitAuth from "../git/GitAuth";
import RepoCache from "../git/RepoCache";
import RepoCacheIndex from "../git/RepoCacheIndex";
import RepoCacheRecordGuard from "../git/RepoCacheRecordGuard";
import WorktreeManager from "../git/WorktreeManager";
import type AppRuntime from "./AppRuntime";
import type SystemContext from "./SystemContext";

/** The repository clones from Forgejo below the data folder, and the worktrees made from them. */
export default class RepoContext {
  private _auth: GitAuth | undefined;
  private _index: RepoCacheIndex | undefined;
  private _repos: RepoCache | undefined;
  private _worktrees: WorktreeManager | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _system: SystemContext,
  ) {}

  public get auth(): GitAuth {
    if (this._auth === undefined) {
      this._auth = new GitAuth(this._config.forgejo.all);
    }

    return this._auth;
  }

  public get index(): RepoCacheIndex {
    if (this._index === undefined) {
      const guard = new RepoCacheRecordGuard();
      this._index = new RepoCacheIndex(this._system.files, this._system.paths, guard, this._runtime.clock);
    }

    return this._index;
  }

  public get repos(): RepoCache {
    if (this._repos === undefined) {
      const system = this._system;
      const borrowed = new BorrowedFetch(system.git, system.files, this._runtime.logger);
      this._repos = new RepoCache(system.git, system.files, system.paths, this.auth, borrowed, this.index, this._config.forgejo);
    }

    return this._repos;
  }

  public get worktrees(): WorktreeManager {
    if (this._worktrees === undefined) {
      this._worktrees = new WorktreeManager(this._system.git, this._system.files, this._system.paths);
    }

    return this._worktrees;
  }
}
