import type CommentFormListenerInterface from "./CommentFormListenerInterface";
import type PanelMinimizer from "./PanelMinimizer";
import type PanelPlacer from "./PanelPlacer";
import type PanelRestoreListenerInterface from "./PanelRestoreListenerInterface";

/**
 * Makes room for a comment form that opens where the panel is: the panel is minimized and moves to
 * the other side of its line. A panel opened while the form was still loading came second, so it stays
 * in full and only follows its line. The form is never touched, since it may hold a half-written comment.
 */
export default class PanelYielder implements CommentFormListenerInterface, PanelRestoreListenerInterface {
  /** How often the panel had been opened when the form was requested. */
  private _openings = 0;

  public constructor(
    private readonly _minimizer: PanelMinimizer,
    private readonly _placer: PanelPlacer,
  ) {}

  public onCommentFormRequested(): void {
    this._openings = this._placer.openings;
  }

  public onCommentForm(row: Element): void {
    // A form further up has pushed the panel's line down.
    this._placer.refresh();
    const isOpenedLater = this._placer.openings !== this._openings;
    if (isOpenedLater || !this._placer.isInWayOf(row)) {
      return;
    }

    this._minimizer.minimize();
    this._placer.yieldTo(row);
  }

  public onRestore(): void {
    this._placer.settle();
  }
}
