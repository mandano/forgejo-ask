import type SentRequests from "../app/SentRequests";
import type ThreadModes from "../app/ThreadModes";
import type AskTargetDto from "../request/AskTargetDto";
import type ThreadSession from "../threads/ThreadSession";
import type ThreadTurnDto from "../threads/ThreadTurnDto";
import type AskTargetLabel from "./AskTargetLabel";
import type ModelViewFactory from "./ModelViewFactory";
import type ModeLabels from "./ModeLabels";
import type ModeOptionDto from "./ModeOptionDto";
import type ModeViewDto from "./ModeViewDto";
import type PageProfileDto from "./PageProfileDto";
import type PanelTurnDto from "./PanelTurnDto";
import type PanelViewDto from "./PanelViewDto";

/** Combines the stored turns with the question being answered and its partial answer, the requests of this panel's questions, and the thread's mode and model. */
export default class PanelViewFactory {
  public static readonly THINKING = "Thinking…";

  public constructor(
    private readonly _label: AskTargetLabel,
    private readonly _modes: ThreadModes,
    private readonly _modeLabels: ModeLabels,
    private readonly _models: ModelViewFactory,
    private readonly _profile: PageProfileDto,
  ) {}

  public create(target: AskTargetDto, session: ThreadSession, status: string, requests: SentRequests): PanelViewDto {
    const shown: ThreadTurnDto[] = [...session.thread.turns];
    const question = session.pendingQuestion;
    if (question !== undefined) {
      const answer: ThreadTurnDto = { role: "assistant", text: session.pendingAnswer === "" ? PanelViewFactory.THINKING : session.pendingAnswer };
      if (session.pendingTools.length > 0) {
        answer.tools = session.pendingTools;
      }
      shown.push({ role: "user", text: question }, answer);
    }
    const turns = this.withRequests(shown, requests);

    const title = this._label.format(target);
    // Stored turns are complete pairs, so any stored turn means an answer exists.
    // An orphaned thread's line is gone, so there is no comment box to fill; a commit has no review comments.
    const canPromote = this._profile.promotable && target.line !== undefined && target.orphaned !== true && session.thread.turns.length > 0;
    const mode = this.mode(session);
    const model = this._models.create(session);
    return { title, turns, busy: session.isBusy, canPromote, status, mode, model };
  }

  /** Copies the turns that get a request, so it never ends up in the stored thread. */
  private withRequests(shown: ThreadTurnDto[], requests: SentRequests): PanelTurnDto[] {
    const turns: PanelTurnDto[] = [];
    for (const [index, turn] of shown.entries()) {
      const request = requests.at(index);
      turns.push(request === undefined ? turn : { ...turn, request });
    }

    return turns;
  }

  private mode(session: ThreadSession): ModeViewDto {
    const selected = this._modes.modeFor(session.mode);
    const chosen = this._modes.chosenFor(session.mode);
    // Without a thread mode or a setting, the backend's default applies.
    const label = chosen === undefined ? this._modeLabels.defaultText(selected, this._modes.outage) : this._modeLabels.text(chosen);
    const options: ModeOptionDto[] = [];
    if (session.canChooseMode) {
      for (const mode of this._modes.offered()) {
        const text = this._modeLabels.text(mode);
        options.push({ mode, label: text });
      }
    }

    const view: ModeViewDto = { options, label };
    if (selected !== undefined) {
      view.selected = selected;
    }

    return view;
  }
}
