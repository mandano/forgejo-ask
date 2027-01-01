import SystemClock from "@forgejo-ask/shared/SystemClock";
import ThreadContentCapture from "../app/ThreadContentCapture";
import ThreadLifecycle from "../app/ThreadLifecycle";
import AskTargetMatcher from "../request/AskTargetMatcher";
import LineContentReader from "../threads/LineContentReader";
import ThreadKey from "../threads/ThreadKey";
import ThreadModeRule from "../threads/ThreadModeRule";
import ThreadRepository from "../threads/ThreadRepository";
import ThreadTargetReader from "../threads/ThreadTargetReader";
import type PageContext from "./PageContext";

/** The page's threads in `localStorage`. The buttons, the panel and the relocation all read the same repository. */
export default class ThreadsContext {
  private _repository: ThreadRepository | undefined;
  private _lifecycle: ThreadLifecycle | undefined;
  private _matcher: AskTargetMatcher | undefined;

  public constructor(private readonly _page: PageContext) {}

  public get repository(): ThreadRepository {
    if (this._repository === undefined) {
      const store = this._page.app.storage.threads;
      const modeRule = new ThreadModeRule();
      const keys = new ThreadKey();
      const clock = new SystemClock();
      const targets = new ThreadTargetReader();
      this._repository = new ThreadRepository(store, keys, this._page.location, clock, modeRule, targets);
    }

    return this._repository;
  }

  /** Resolving a thread deletes it here and queues its backend session for deletion. */
  public get lifecycle(): ThreadLifecycle {
    if (this._lifecycle === undefined) {
      const lineSource = this._page.source.lineSource;
      const reader = new LineContentReader();
      const capture = new ThreadContentCapture(lineSource, this.repository, reader);
      const resolves = this._page.app.backend.resolves;
      this._lifecycle = new ThreadLifecycle(this.repository, resolves, capture);
    }

    return this._lifecycle;
  }

  public get matcher(): AskTargetMatcher {
    if (this._matcher === undefined) {
      this._matcher = new AskTargetMatcher();
    }

    return this._matcher;
  }
}
