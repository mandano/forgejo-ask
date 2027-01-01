import type BackendConfig from "../config/BackendConfig";
import GitRemoteReader from "../local/GitRemoteReader";
import LocalCloneCatalog from "../local/LocalCloneCatalog";
import LocalRepoFinder from "../local/LocalRepoFinder";
import LocalRepoIds from "../local/LocalRepoIds";
import LocalRepoScanner from "../local/LocalRepoScanner";
import RemoteUrlMatcher from "../local/RemoteUrlMatcher";
import RemoteUrlParser from "../local/RemoteUrlParser";
import type AppRuntime from "./AppRuntime";
import type SystemContext from "./SystemContext";

/** The reviewer's own clones below `FORGEJO_ASK_LOCAL_ROOTS`, kept in memory only. */
export default class LocalRepoContext {
  private _finder: LocalRepoFinder | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
    private readonly _system: SystemContext,
  ) {}

  public get finder(): LocalRepoFinder {
    if (this._finder === undefined) {
      const scanner = new LocalRepoScanner(this._system.files, this._config.localRoots);
      const remotes = new GitRemoteReader(this._system.git);
      const catalog = new LocalCloneCatalog(scanner, remotes, this._runtime.clock);
      const parser = new RemoteUrlParser();
      const matcher = new RemoteUrlMatcher(parser, this._config.forgejo);
      const ids = new LocalRepoIds(this._config.secret);
      this._finder = new LocalRepoFinder(catalog, matcher, ids);
    }

    return this._finder;
  }
}
