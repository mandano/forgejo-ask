import type CommentRowFinder from "../forgejo/CommentRowFinder";
import ForgejoSelectors from "../forgejo/ForgejoSelectors";
import type Poller from "../timing/Poller";
import type CommentFormListenerInterface from "./CommentFormListenerInterface";
import type PageWatcherInterface from "./PageWatcherInterface";

/**
 * Tells when Forgejo opens a comment form in the diff, after a click on "+" or "Reply". Forgejo loads
 * the form of "+" from the server, so the form is polled for. The click itself is left alone.
 */
export default class CommentFormWatcher implements PageWatcherInterface {
  private static readonly OPENERS = `${ForgejoSelectors.COMMENT_BUTTON}, ${ForgejoSelectors.REPLY_BUTTON}`;

  public constructor(
    private readonly _rows: CommentRowFinder,
    private readonly _poller: Poller,
    private readonly _listener: CommentFormListenerInterface,
  ) {}

  public start(root: Element): void {
    root.addEventListener("click", (event) => this.onClick(event));
  }

  private onClick(event: Event): void {
    const target = event.target;
    if (target === null || !this.isElement(target)) {
      return;
    }

    const opener = target.closest(CommentFormWatcher.OPENERS);
    if (opener !== null) {
      this._listener.onCommentFormRequested();
      void this.waitForForm(opener);
    }
  }

  private async waitForForm(opener: Element): Promise<void> {
    const row = await this._poller.until(() => this.shownRow(opener));
    if (row !== undefined) {
      this._listener.onCommentForm(row);
    }
  }

  private shownRow(opener: Element): Element | undefined {
    const row = this._rows.openedBy(opener);
    return row !== undefined && this._rows.hasShownForm(row) ? row : undefined;
  }

  private isElement(target: EventTarget): target is Element {
    return "closest" in target;
  }
}
