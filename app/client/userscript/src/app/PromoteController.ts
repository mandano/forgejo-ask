import type CommentBoxInterface from "../comment/CommentBoxInterface";
import type CommentDraftBuilder from "../comment/CommentDraftBuilder";
import type CommentFillResult from "../comment/CommentFillResult";
import type PanelInterface from "../ui/PanelInterface";
import type PromoteListenerInterface from "../ui/PromoteListenerInterface";
import type OpenThread from "./OpenThread";
import type OpenThreadHostInterface from "./OpenThreadHostInterface";

/**
 * "Promote to comment": puts the open thread's last answer into Forgejo's own comment box on its
 * line. The reviewer edits and submits it; nothing is posted from here. The panel closes once the
 * box is filled, so it doesn't cover the box.
 */
export default class PromoteController implements PromoteListenerInterface {
  public static readonly NO_ANSWER = "There is no answer to promote yet.";
  public static readonly NO_BUTTON =
    "Forgejo shows no comment button for this line here. Sign in, or open the diff view the thread was asked in.";
  public static readonly NOT_OPENED = "Forgejo's comment box didn't open. Try its \"+\" button on the line.";

  public constructor(
    private readonly _host: OpenThreadHostInterface,
    private readonly _drafts: CommentDraftBuilder,
    private readonly _commentBox: CommentBoxInterface,
    private readonly _panel: PanelInterface,
  ) {}

  public onPromote(): void {
    const open = this._host.openThread;
    if (open !== undefined) {
      void this.promote(open);
    }
  }

  private async promote(open: OpenThread): Promise<void> {
    const filePath = open.target.filePath;
    const line = open.target.line;
    if (filePath === undefined || line === undefined) {
      return;
    }

    const draft = this._drafts.build(open.session.thread);
    if (draft === undefined) {
      this._host.showStatus(open, PromoteController.NO_ANSWER);
      return;
    }

    const result = await this._commentBox.fill(filePath, line, draft);
    this.report(open, result);
  }

  private report(open: OpenThread, result: CommentFillResult): void {
    if (result === "filled") {
      this.closeIfOpen(open);
      return;
    }

    const message = result === "no-button" ? PromoteController.NO_BUTTON : PromoteController.NOT_OPENED;
    this._host.showStatus(open, message);
  }

  private closeIfOpen(open: OpenThread): void {
    if (this._host.openThread === open) {
      this._panel.hide();
    }
  }
}
