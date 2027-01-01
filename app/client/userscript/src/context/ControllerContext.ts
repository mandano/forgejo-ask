import AnswerService from "../app/AnswerService";
import AskController from "../app/AskController";
import ModelResolver from "../app/ModelResolver";
import PromoteController from "../app/PromoteController";
import QuestionSettler from "../app/QuestionSettler";
import ThreadModels from "../app/ThreadModels";
import ThreadModes from "../app/ThreadModes";
import CommentDraftBuilder from "../comment/CommentDraftBuilder";
import CommentTextMerger from "../comment/CommentTextMerger";
import CommentBox from "../forgejo/CommentBox";
import CommentButtonLocator from "../forgejo/CommentButtonLocator";
import CommentFormFinder from "../forgejo/CommentFormFinder";
import DiffRowReader from "../forgejo/DiffRowReader";
import Poller from "../timing/Poller";
import WindowTimer from "../timing/WindowTimer";
import LeaveWarning from "../ui/LeaveWarning";
import ModelViewFactory from "../ui/ModelViewFactory";
import ModeLabels from "../ui/ModeLabels";
import PanelViewFactory from "../ui/PanelViewFactory";
import type PageContext from "./PageContext";

/** What happens when a button is clicked: the question's mode and model, its answer, and copying an answer into Forgejo's comment box. */
export default class ControllerContext {
  /** Forgejo loads its comment form from the server; wait up to 5 s for it. */
  public static readonly COMMENT_FORM_POLL_MILLISECONDS = 100;
  public static readonly COMMENT_FORM_POLL_ATTEMPTS = 50;

  private _modes: ThreadModes | undefined;
  private _models: ThreadModels | undefined;
  private _controller: AskController | undefined;
  private _promoter: PromoteController | undefined;

  public constructor(private readonly _page: PageContext) {}

  public get modes(): ThreadModes {
    if (this._modes === undefined) {
      const repo = this._page.repo;
      const settings = this._page.app.storage.settings;
      this._modes = new ThreadModes(repo.capabilities, repo.settings, settings, repo.modeResolver, repo.localRepos);
    }

    return this._modes;
  }

  public get models(): ThreadModels {
    if (this._models === undefined) {
      const repo = this._page.repo;
      const settings = this._page.app.storage.settings;
      const resolver = new ModelResolver();
      this._models = new ThreadModels(repo.capabilities, repo.settings, settings, resolver);
    }

    return this._models;
  }

  public get controller(): AskController {
    if (this._controller === undefined) {
      const threads = this._page.threads;
      const view = this._page.view;
      const askClient = this._page.app.backend.askClient;
      const leaveWarning = new LeaveWarning(this._page.app.runtime.window);
      const answers = new AnswerService(this._page.source.requests, askClient, leaveWarning);
      const settler = new QuestionSettler(this.modes, this.models);
      const views = this.views();
      this._controller = new AskController(threads.lifecycle, answers, settler, view.panel, views, view.indicators, threads.matcher);
    }

    return this._controller;
  }

  /** Fills Forgejo's comment box with an answer; nothing is posted until the user submits it. */
  public get promoter(): PromoteController {
    if (this._promoter === undefined) {
      const drafts = new CommentDraftBuilder();
      const box = this.commentBox();
      this._promoter = new PromoteController(this.controller, drafts, box, this._page.view.panel);
    }

    return this._promoter;
  }

  private views(): PanelViewFactory {
    const view = this._page.view;
    const profile = view.profile;
    const settingsUi = this._page.app.settingsUi;
    const modelViews = new ModelViewFactory(this.modes, this.models, settingsUi.modelLabels);
    // The panel names the `diff` mode by what it sends on this page.
    const modeLabels = new ModeLabels(settingsUi.outageLabels, profile.diffModeLabel);
    return new PanelViewFactory(view.label, this.modes, modeLabels, modelViews, profile);
  }

  private commentBox(): CommentBox {
    const runtime = this._page.app.runtime;
    const window = runtime.window;
    const timer = new WindowTimer(runtime.setTimeout);
    const poller = new Poller(timer, ControllerContext.COMMENT_FORM_POLL_MILLISECONDS, ControllerContext.COMMENT_FORM_POLL_ATTEMPTS);
    const rows = new DiffRowReader();
    const buttons = new CommentButtonLocator(window, rows);
    const forms = new CommentFormFinder(window);
    const merger = new CommentTextMerger();
    return new CommentBox(window, buttons, forms, poller, merger);
  }
}
