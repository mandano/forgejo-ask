import type PageLocationDto from "../forgejo/PageLocationDto";
import type ClickedTargetDto from "../trust/ClickedTargetDto";
import type SiteTrustedListenerInterface from "../trust/SiteTrustedListenerInterface";
import AskStyles from "../ui/AskStyles";
import type AskTargetListenerInterface from "../ui/AskTargetListenerInterface";
import type AppContext from "./AppContext";
import ControllerContext from "./ControllerContext";
import DiffSourceContext from "./DiffSourceContext";
import FileSourceContext from "./FileSourceContext";
import PageStartContext from "./PageStartContext";
import type RepoContext from "./RepoContext";
import type SourceContextInterface from "./SourceContextInterface";
import ThreadsContext from "./ThreadsContext";
import ViewContext from "./ViewContext";

/**
 * What the script adds to a PR, commit or file view page. Built only when the location is known and
 * the page has its root. Its parts take this context, since each needs several of the others.
 */
export default class PageContext implements SiteTrustedListenerInterface {
  private _source: SourceContextInterface | undefined;
  private _threads: ThreadsContext | undefined;
  private _view: ViewContext | undefined;
  private _controller: ControllerContext | undefined;
  private _startup: PageStartContext | undefined;

  public constructor(
    private readonly _app: AppContext,
    private readonly _repo: RepoContext,
  ) {}

  public get app(): AppContext {
    return this._app;
  }

  public get repo(): RepoContext {
    return this._repo;
  }

  public get location(): PageLocationDto {
    return this._repo.location;
  }

  /** The diff on a PR or commit page, the file on a file view. */
  public get source(): SourceContextInterface {
    if (this._source === undefined) {
      const runtime = this._app.runtime;
      const location = this.location;
      const buttons = this.startup.buttonPreferences;
      this._source = location.kind === "file" ? new FileSourceContext(runtime, location, buttons) : new DiffSourceContext(runtime, location, buttons);
    }

    return this._source;
  }

  public get threads(): ThreadsContext {
    if (this._threads === undefined) {
      this._threads = new ThreadsContext(this);
    }

    return this._threads;
  }

  public get view(): ViewContext {
    if (this._view === undefined) {
      this._view = new ViewContext(this);
    }

    return this._view;
  }

  public get controller(): ControllerContext {
    if (this._controller === undefined) {
      this._controller = new ControllerContext(this);
    }

    return this._controller;
  }

  public get startup(): PageStartContext {
    if (this._startup === undefined) {
      this._startup = new PageStartContext(this);
    }

    return this._startup;
  }

  /** Adds the styles, then starts the page, or its locked form while the site isn't trusted. */
  public start(root: Element): void {
    const styles = new AskStyles();
    styles.inject(this._app.runtime.document);
    if (this._app.storage.siteTrust.state === "trusted") {
      this.open(root);
      return;
    }

    const gate = this.startup.locked.gate;
    gate.listen(this);
    gate.start(root);
  }

  /** The user trusted the site: the page starts as usual, with the panel of the button they clicked. */
  public onTrusted(root: Element, clicked: ClickedTargetDto | undefined): void {
    const resolves = this._app.backend.resolves;
    void resolves.flush();
    this.open(root);
    if (clicked !== undefined) {
      const controller: AskTargetListenerInterface = this.controller.controller;
      controller.onAsk(clicked.target, clicked.anchor);
    }
  }

  /** Connects the listeners and starts the page the way its kind needs. */
  private open(root: Element): void {
    this.listen();
    const pageStart = this.startup.pageStart;
    pageStart.start(root);
  }

  private listen(): void {
    const view = this.view;
    const controller = this.controller.controller;
    view.buttons.listen(controller);
    view.pageButton.listen(controller);
    view.panel.listen(controller);
    view.panel.listenPromote(this.controller.promoter);
    view.panel.listenSettings(this._app.settingsUi.modal);
    view.badge.listen(controller);
    const openThreads = this._app.settingsUi.openThreads;
    view.badge.listenAll(openThreads);
    openThreads.listen(controller);
    this._repo.capabilities.listen(controller);
  }
}
