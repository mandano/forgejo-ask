import type AskMode from "@forgejo-ask/shared/AskMode";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type TransportRequestDto from "../backend/TransportRequestDto";
import type AskTargetDto from "../request/AskTargetDto";
import type AskTargetMatcher from "../request/AskTargetMatcher";
import type AskTargetListenerInterface from "../ui/AskTargetListenerInterface";
import type BadgeListenerInterface from "../ui/BadgeListenerInterface";
import type PanelInterface from "../ui/PanelInterface";
import type PanelListenerInterface from "../ui/PanelListenerInterface";
import type PanelViewFactory from "../ui/PanelViewFactory";
import type ThreadIndicatorsInterface from "../ui/ThreadIndicatorsInterface";
import type ThreadsRemovedListenerInterface from "../ui/ThreadsRemovedListenerInterface";
import type AnswerService from "./AnswerService";
import type AnswerSinkInterface from "./AnswerSinkInterface";
import type CapabilitiesListenerInterface from "./CapabilitiesListenerInterface";
import OpenThread from "./OpenThread";
import type OpenThreadHostInterface from "./OpenThreadHostInterface";
import PendingAnswer from "./PendingAnswer";
import type QuestionDto from "./QuestionDto";
import type QuestionSettler from "./QuestionSettler";
import type ThreadLifecycle from "./ThreadLifecycle";

/**
 * Connects buttons, panel, storage and backend. One thread is open at a time. A thread is
 * stored once it has an answer; resolving deletes it, ignores any answer still arriving and
 * has the backend delete the thread's agent session.
 */
export default class AskController
  implements
    AskTargetListenerInterface,
    PanelListenerInterface,
    BadgeListenerInterface,
    AnswerSinkInterface,
    OpenThreadHostInterface,
    CapabilitiesListenerInterface,
    ThreadsRemovedListenerInterface
{
  private _open: OpenThread | undefined;

  public constructor(
    private readonly _threads: ThreadLifecycle,
    private readonly _answers: AnswerService,
    private readonly _settler: QuestionSettler,
    private readonly _panel: PanelInterface,
    private readonly _views: PanelViewFactory,
    private readonly _indicators: ThreadIndicatorsInterface,
    private readonly _matcher: AskTargetMatcher,
  ) {}

  public get openThread(): OpenThread | undefined {
    return this._open;
  }

  public showStatus(thread: OpenThread, status: string): void {
    if (thread !== this._open) {
      return;
    }

    thread.status = status;
    this.render();
  }

  public onAsk(target: AskTargetDto, anchor: Element): void {
    this.toggle(target, anchor);
  }

  public onOpenThread(target: AskTargetDto): void {
    const anchor = this._indicators.anchorFor(target);
    this.toggle(target, anchor);
  }

  public onSend(question: string): void {
    const open = this._open;
    if (open === undefined || open.session.isBusy) {
      return;
    }

    const asked: QuestionDto = {
      target: open.target,
      question,
      history: open.session.history(),
      sessionId: open.session.sessionId,
      mode: open.session.mode,
      model: open.session.model,
    };
    // Settled before the answer starts, so the thread stores the model it was asked with.
    const settled = this._settler.settle(asked);
    open.session.start(question, settled.model);
    open.status = "";
    open.abort = new AbortController();
    this.render();

    const listener = new PendingAnswer(this, open);
    void this._answers.ask(settled, listener, open.abort.signal);
  }

  /** The question's request, for "Show request" under it. It stays in memory. */
  public onQuestionSent(thread: OpenThread, request: TransportRequestDto): void {
    if (thread !== this._open) {
      return;
    }

    const turn = this.runningTurn(thread);
    thread.requests.record(turn, request);
    this.render();
  }

  /** The position the running question takes among the thread's turns once it is answered. */
  private runningTurn(thread: OpenThread): number {
    return thread.session.thread.turns.length;
  }

  public onAnswerEvent(thread: OpenThread, event: StreamEventDto): void {
    if (thread !== this._open) {
      return;
    }

    if (event.type === "session") {
      thread.session.attachSession(event.sessionId, event.mode, event.model);
      return;
    }

    if (event.type === "delta") {
      thread.session.append(event.text);
    } else if (event.type === "tool") {
      thread.session.addTool(event.call);
    } else if (event.type === "done") {
      const stored = thread.session.complete();
      void this._threads.save(thread.target, stored);
      this._indicators.refresh();
    } else {
      const turn = this.runningTurn(thread);
      thread.requests.drop(turn);
      const question = thread.session.fail();
      thread.status = event.message;
      this._panel.setInput(question);
    }

    this.render();
  }

  public onResolve(): void {
    const open = this._open;
    if (open === undefined) {
      return;
    }

    const sessionId = open.session.sessionId;
    open.abort.abort();
    this._open = undefined;
    this._threads.resolve(open.target, sessionId);
    this._panel.clear();
    this._panel.hide();
    this._indicators.refresh();
  }

  /**
   * The open threads popup deleted threads and queued their sessions. If the panel shows one of
   * them, it closes as on Resolve, and an answer still arriving is dropped instead of saved again.
   */
  public onThreadsRemoved(keys: string[]): void {
    const open = this._open;
    if (open !== undefined && this.isAmong(open, keys)) {
      open.abort.abort();
      this._open = undefined;
      this._panel.clear();
      this._panel.hide();
    }

    this._indicators.refresh();
  }

  private isAmong(open: OpenThread, keys: string[]): boolean {
    const key = this._threads.keyOf(open.target);
    return keys.includes(key);
  }

  /** Hides the panel and forgets the requests it could show; an answer still arriving is saved. */
  public onClose(): void {
    this._panel.hide();
    this._open?.requests.clear();
    this.render();
  }

  public onModeChange(mode: AskMode): void {
    const open = this._open;
    if (open === undefined) {
      return;
    }

    open.session.chooseMode(mode);
    this.render();
  }

  public onModelChange(model: string): void {
    const open = this._open;
    if (open === undefined) {
      return;
    }

    open.session.chooseModel(model);
    this.render();
  }

  /** The backend's modes and models arrived: the open thread's pickers can show them. */
  public onCapabilities(): void {
    this.render();
  }

  /** Asking again for the thread the panel shows in full hides the panel, like closing it. */
  private toggle(target: AskTargetDto, anchor: Element | undefined): void {
    if (this.isShownInFull(target)) {
      this.onClose();
      return;
    }

    this.open(target, anchor);
  }

  private isShownInFull(target: AskTargetDto): boolean {
    const current = this._open;
    return current !== undefined && this._panel.isExpanded() && this._matcher.matches(current.target, target);
  }

  private open(target: AskTargetDto, anchor: Element | undefined): void {
    const current = this._open;
    if (current !== undefined && this._matcher.matches(current.target, target)) {
      this._panel.show(anchor);
      this.render();
      return;
    }

    if (current !== undefined && current.session.isBusy) {
      current.abort.abort();
      current.session.fail();
    }

    const session = this._threads.startSession(target);
    this._open = new OpenThread(target, session);
    this._panel.setInput("");
    this._panel.show(anchor);
    this.render();
  }

  private render(): void {
    const open = this._open;
    if (open === undefined) {
      return;
    }

    const view = this._views.create(open.target, open.session, open.status, open.requests);
    this._panel.render(view);
  }
}
