import type AppRuntime from "./AppRuntime";
import BackendContext from "./BackendContext";
import PageContext from "./PageContext";
import RepoContext from "./RepoContext";
import type ScriptPage from "./ScriptPage";
import SettingsUiContext from "./SettingsUiContext";
import StorageContext from "./StorageContext";

/**
 * The userscript's object graph. Each part is built on first use and then shared, so every user of
 * a collaborator sees the same one. No getter touches the page or the network; `start()` does.
 */
export default class AppContext {
  private _storage: StorageContext | undefined;
  private _backend: BackendContext | undefined;
  private _repo: RepoContext | undefined;
  private _settingsUi: SettingsUiContext | undefined;
  private _page: PageContext | undefined;

  public constructor(
    private readonly _runtime: AppRuntime,
    private readonly _scriptPage: ScriptPage,
  ) {}

  public get runtime(): AppRuntime {
    return this._runtime;
  }

  public get storage(): StorageContext {
    if (this._storage === undefined) {
      this._storage = new StorageContext(this._runtime);
    }

    return this._storage;
  }

  public get backend(): BackendContext {
    if (this._backend === undefined) {
      this._backend = new BackendContext(this._runtime, this.storage);
    }

    return this._backend;
  }

  /** Whenever the URL names a repository, even if the page has no root, so the settings show its section. */
  public get repo(): RepoContext | undefined {
    const location = this._scriptPage.location;
    if (this._repo === undefined && location !== undefined) {
      this._repo = new RepoContext(location, this.storage, this.backend);
    }

    return this._repo;
  }

  public get settingsUi(): SettingsUiContext {
    if (this._settingsUi === undefined) {
      this._settingsUi = new SettingsUiContext(this._runtime, this.storage, this.backend, this.repo);
    }

    return this._settingsUi;
  }

  /** Only when the location is known and the page has its root: nothing is added to the page otherwise. */
  public get page(): PageContext | undefined {
    const repo = this.repo;
    if (this._page === undefined && repo !== undefined && this._scriptPage.root !== undefined) {
      this._page = new PageContext(this, repo);
    }

    return this._page;
  }

  public start(): void {
    this.registerCommands();
    const purge = this.settingsUi.sitePurge;
    purge.run();
    const trust = this.storage.siteTrust.state;
    if (trust === "off") {
      return;
    }

    if (trust === "trusted") {
      // Backend sessions resolved while the backend was down are deleted now, on every Forgejo page.
      const resolves = this.backend.resolves;
      void resolves.flush();
    }

    const page = this.page;
    const root = this._scriptPage.root;
    if (page !== undefined && root !== undefined) {
      page.start(root);
    }
  }

  /** On every matched page, so the settings can switch a site back on. */
  private registerCommands(): void {
    const menu = this._runtime.platform.menu;
    const modal = this.settingsUi.modal;
    menu.addSettings(() => modal.onOpenSettings());
    const openThreads = this.settingsUi.openThreads;
    menu.addOpenThreads(() => openThreads.onOpenThreads());
  }
}
