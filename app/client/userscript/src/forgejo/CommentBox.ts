import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type CommentBoxInterface from "../comment/CommentBoxInterface";
import type CommentFillResult from "../comment/CommentFillResult";
import type CommentTextMerger from "../comment/CommentTextMerger";
import type Poller from "../timing/Poller";
import type CommentButtonLocator from "./CommentButtonLocator";
import type CommentFormFinder from "./CommentFormFinder";

/**
 * Opens Forgejo's own comment box on a line the way a click would: "Reply" on an existing
 * conversation, else "+". Forgejo loads the form asynchronously, so the text box is polled for.
 * The text is only typed in; submitting stays with the reviewer.
 */
export default class CommentBox implements CommentBoxInterface {
  public constructor(
    private readonly _view: Window & typeof globalThis,
    private readonly _locator: CommentButtonLocator,
    private readonly _forms: CommentFormFinder,
    private readonly _poller: Poller,
    private readonly _merger: CommentTextMerger,
  ) {}

  public async fill(filePath: string, line: LineAnchorDto, text: string): Promise<CommentFillResult> {
    const button = this._locator.find(filePath, line);
    if (button === undefined) {
      return "no-button";
    }

    const opener = this._forms.replyButton(button, line.side) ?? button;
    opener.click();
    const textarea = await this._poller.until(() => this._forms.textarea(button, line.side));
    if (textarea === undefined) {
      return "not-opened";
    }

    this.write(textarea, text);
    return "filled";
  }

  private write(textarea: HTMLTextAreaElement, text: string): void {
    textarea.value = this._merger.merge(textarea.value, text);
    // Forgejo's editor tracks changes through `input`.
    const changed = new this._view.Event("input", { bubbles: true });
    textarea.dispatchEvent(changed);
    textarea.focus();
  }
}
