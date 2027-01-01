import type AskTargetDto from "../request/AskTargetDto";
import type ThreadRepository from "../threads/ThreadRepository";
import type AskButtons from "./AskButtons";
import type PageAskButton from "./PageAskButton";
import type ThreadBadge from "./ThreadBadge";
import type ThreadIndicatorsInterface from "./ThreadIndicatorsInterface";

/** Keeps the "has a thread" button marks and the badge in step with storage. */
export default class ThreadIndicators implements ThreadIndicatorsInterface {
  public constructor(
    private readonly _buttons: AskButtons,
    private readonly _pageButton: PageAskButton,
    private readonly _badge: ThreadBadge,
    private readonly _repository: ThreadRepository,
  ) {}

  public refresh(): void {
    this._buttons.refresh();
    this._pageButton.refresh();
    const targets = this._repository.targets();
    this._badge.update(targets);
  }

  /**
   * The element to open a panel next to, if the target's row is on the page. A PR or commit thread
   * has none: its panel floats.
   */
  public anchorFor(target: AskTargetDto): Element | undefined {
    return this._buttons.anchorFor(target);
  }
}
