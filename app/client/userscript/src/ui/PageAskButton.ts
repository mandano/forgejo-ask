import type AskTargetDto from "../request/AskTargetDto";
import ForgejoSelectors from "../forgejo/ForgejoSelectors";
import AskButtons from "./AskButtons";
import type AskTargetListenerInterface from "./AskTargetListenerInterface";
import type PageProfileDto from "./PageProfileDto";
import type ThreadPresenceInterface from "./ThreadPresenceInterface";

/**
 * "Ask about PR" or "Ask about commit": one button for questions about the whole pull request or
 * commit. It sits in the bar above the file list, or right above the list when that bar isn't there.
 * Its panel floats, since the question belongs to no row.
 */
export default class PageAskButton {
  public static readonly BUTTON_CLASS = "forgejo-ask-pr-button";
  private static readonly TARGET: AskTargetDto = {};

  private _button: HTMLButtonElement | undefined;
  private _listener: AskTargetListenerInterface | undefined;

  public constructor(
    private readonly _document: Document,
    private readonly _presence: ThreadPresenceInterface,
    private readonly _profile: PageProfileDto,
  ) {}

  public listen(listener: AskTargetListenerInterface): void {
    this._listener = listener;
  }

  /** Adds the button once; Forgejo doesn't replace the bar or the diff root. */
  public install(diffRoot: Element): void {
    if (this._button !== undefined) {
      return;
    }

    const button = this.create();
    const actions = this._document.querySelector(ForgejoSelectors.DIFF_TOOLBAR_ACTIONS);
    if (actions === null) {
      diffRoot.before(button);
    } else {
      actions.prepend(button);
    }

    this._button = button;
    this.refresh();
  }

  /** Updates the "has a thread" marker, after a thread was saved or resolved. */
  public refresh(): void {
    if (this._button === undefined) {
      return;
    }

    const hasThread = this._presence.hasThread(PageAskButton.TARGET);
    this._button.classList.toggle(AskButtons.HAS_THREAD_CLASS, hasThread);
  }

  private create(): HTMLButtonElement {
    const button = this._document.createElement("button");
    button.type = "button";
    button.className = `ui basic tiny button ${PageAskButton.BUTTON_CLASS}`;
    button.textContent = this._profile.buttonLabel;
    button.title = this._profile.buttonTitle;
    button.addEventListener("click", (event) => this.onClick(event));
    return button;
  }

  private onClick(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this._listener?.onAsk(PageAskButton.TARGET, undefined);
  }
}
