import type AskMode from "@forgejo-ask/shared/AskMode";
import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";
import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import type PendingRunDto from "./PendingRunDto";
import type ThreadDto from "./ThreadDto";
import type ThreadModeRule from "./ThreadModeRule";
import type ThreadTurnDto from "./ThreadTurnDto";

/**
 * The state rules of one open thread. A question and its answer join the stored turns only
 * once the answer is complete, so a stored thread always holds whole user/assistant pairs.
 * A session id announced by the backend is committed the same way, and so is the mode of a
 * thread whose first question left it to the backend's default: the mode the backend announced,
 * else the one `ThreadModeRule` infers. The model the question was sent with (or the one the
 * backend announced) is committed too, so every follow-up uses it.
 */
export default class ThreadSession {
  private _pendingQuestion: string | undefined;
  private _pendingAnswer = "";
  private _pendingTools: ToolCallDto[] = [];
  private _pending: PendingRunDto = {};

  public constructor(
    private _thread: ThreadDto,
    private readonly _clock: ClockInterface,
    private readonly _modeRule: ThreadModeRule,
  ) {}

  /** The thread's mode, to send with each question; missing until it is picked or the first answer completes. */
  public get mode(): AskMode | undefined {
    return this._thread.mode;
  }

  /** The thread's model; missing until it is picked or the first answer completes, and in threads from before models could be chosen. */
  public get model(): string | undefined {
    return this._thread.model;
  }

  public get thread(): ThreadDto {
    return this._thread;
  }

  public get isBusy(): boolean {
    return this._pendingQuestion !== undefined;
  }

  public get pendingQuestion(): string | undefined {
    return this._pendingQuestion;
  }

  public get pendingAnswer(): string {
    return this._pendingAnswer;
  }

  /** The agent's tool calls for the running answer. The answer's turn keeps the same array. */
  public get pendingTools(): ToolCallDto[] {
    return this._pendingTools;
  }

  /** The backend session to delete on resolve: the one of the running answer, else the stored one. */
  public get sessionId(): string | undefined {
    return this._pending.sessionId ?? this._thread.sessionId;
  }

  /** The completed turns, to send as `history` with the next question. The tool calls stay here. */
  public history(): ChatTurnDto[] {
    const turns: ChatTurnDto[] = [];
    for (const turn of this._thread.turns) {
      turns.push({ role: turn.role, text: turn.text });
    }

    return turns;
  }

  /** Whether mode and model can still change: no question has been asked or answered yet. */
  public get canChooseMode(): boolean {
    return this._thread.turns.length === 0 && !this.isBusy;
  }

  /** Picks the mode of a thread that has no question yet; ignored afterwards, since a thread keeps its mode. */
  public chooseMode(mode: AskMode): void {
    if (this.canChooseMode) {
      this._thread = { ...this._thread, mode };
    }
  }

  /** Picks the model of a thread that has no question yet; ignored afterwards, since a thread keeps its model. */
  public chooseModel(model: string): void {
    if (this.canChooseMode) {
      this._thread = { ...this._thread, model };
    }
  }

  /** `model` is the one the question is sent with; missing when the backend's default applies and is unknown. */
  public start(question: string, model?: string): void {
    if (this.isBusy) {
      throw new Error("a question is already being answered");
    }

    this._pendingQuestion = question;
    this._pendingAnswer = "";
    this._pending = { model };
  }

  public append(text: string): void {
    if (this.isBusy) {
      this._pendingAnswer += text;
    }
  }

  /** Records a tool call of the running answer. Ignored when idle. */
  public addTool(call: ToolCallDto): void {
    if (this.isBusy) {
      this._pendingTools.push(call);
    }
  }

  /** Records the backend session of the running answer, and the mode and model the backend runs it with. Ignored when idle. */
  public attachSession(sessionId: string, mode?: AskMode, model?: string): void {
    if (this.isBusy) {
      this._pending = { sessionId, mode, model: model ?? this._pending.model };
    }
  }

  /** Commits the question, the answer, the session id and the model; returns the thread to store. */
  public complete(): ThreadDto {
    const question = this._pendingQuestion;
    if (question === undefined) {
      throw new Error("no question is being answered");
    }

    const answer: ThreadTurnDto = { role: "assistant", text: this._pendingAnswer };
    if (this._pendingTools.length > 0) {
      answer.tools = this._pendingTools;
    }
    const turns: ThreadTurnDto[] = [...this._thread.turns, { role: "user", text: question }, answer];
    const updatedAt = this._clock.now().toISOString();
    const thread: ThreadDto = { ...this._thread, turns, updatedAt };
    const sessionId = this.sessionId;
    if (sessionId !== undefined) {
      thread.sessionId = sessionId;
    }
    thread.mode = this._thread.mode ?? this._pending.mode ?? this._modeRule.modeFor(sessionId);
    const model = this._pending.model ?? this._thread.model;
    if (model !== undefined) {
      thread.model = model;
    }

    this._thread = thread;
    this.clearPending();
    return this._thread;
  }

  /** Drops the unanswered question and an uncommitted session id; returns the question to send again. */
  public fail(): string {
    const question = this._pendingQuestion ?? "";
    this.clearPending();
    return question;
  }

  private clearPending(): void {
    this._pendingQuestion = undefined;
    this._pendingAnswer = "";
    this._pendingTools = [];
    this._pending = {};
  }
}
