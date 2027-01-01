import type BackendConfig from "../config/BackendConfig";
import DataPaths from "../files/DataPaths";
import KeyedLock from "../files/KeyedLock";
import NodeFileSystem from "../files/NodeFileSystem";
import GitRunner from "../git/GitRunner";
import type AppRuntime from "./AppRuntime";

/** The adapters to this machine that the other contexts share: the file system, the data folder, the lock and git. */
export default class SystemContext {
  private _files: NodeFileSystem | undefined;
  private _paths: DataPaths | undefined;
  private _lock: KeyedLock | undefined;
  private _git: GitRunner | undefined;

  public constructor(
    private readonly _config: BackendConfig,
    private readonly _runtime: AppRuntime,
  ) {}

  public get files(): NodeFileSystem {
    if (this._files === undefined) {
      this._files = new NodeFileSystem();
    }

    return this._files;
  }

  /** Below the data folder: repo cache, PR worktrees, session records and one Claude Code config folder per session. */
  public get paths(): DataPaths {
    if (this._paths === undefined) {
      this._paths = new DataPaths(this._config.dataDir);
    }

    return this._paths;
  }

  /** One lock for everything that touches a repository or a session, so they never run at once. */
  public get lock(): KeyedLock {
    if (this._lock === undefined) {
      this._lock = new KeyedLock();
    }

    return this._lock;
  }

  public get git(): GitRunner {
    if (this._git === undefined) {
      this._git = new GitRunner(this._runtime.env);
    }

    return this._git;
  }
}
