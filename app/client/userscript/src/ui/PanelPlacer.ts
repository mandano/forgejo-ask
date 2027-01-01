import type CommentRowFinder from "../forgejo/CommentRowFinder";
import ForgejoSelectors from "../forgejo/ForgejoSelectors";
import type PanelHeight from "./PanelHeight";
import type PanelPosition from "./PanelPosition";
import type { Box, PanelPlacementDto } from "./PanelPosition";

type Surroundings = { view: Window; row: Box; container: Box; comments: Box | undefined };

/**
 * Puts the panel next to the line it asks about: below it by default, or above it after a click on
 * the flip button, so the panel doesn't cover the code below the line. Forgejo's comment form or
 * conversation on the line stays visible: the panel goes below it, or above the line when it is tall.
 * Every opened thread starts at that default again. Without a visible line the panel floats and the
 * flip button hides.
 */
export default class PanelPlacer {
  public static readonly ABOVE_CLASS = "forgejo-ask-above";
  public static readonly FLOATING_CLASS = "forgejo-ask-floating";

  private _anchor: Element | undefined;
  private _above = false;
  private _openings = 0;
  /** The comment row the panel moved away from by itself, until the panel is placed anew or flipped. */
  private _yieldedTo: Element | undefined;

  public constructor(
    private readonly _root: HTMLElement,
    private readonly _flip: HTMLButtonElement,
    private readonly _position: PanelPosition,
    private readonly _commentRows: CommentRowFinder,
    private readonly _height: PanelHeight,
  ) {
    this._flip.addEventListener("click", () => this.flip());
  }

  /** How often the panel was placed anew, so a caller can tell whether it was opened since. */
  public get openings(): number {
    return this._openings;
  }

  public place(anchor: Element | undefined): void {
    this._height.reset();
    this.arrange(anchor);
  }

  /** Makes use of more space above the line, for a panel that is there. It never shrinks the panel. */
  public grow(): void {
    if (this._root.hidden || this.isFloating || !this._above) {
      return;
    }

    const surroundings = this.measure();
    if (surroundings !== undefined) {
      this._height.grow(surroundings.row, surroundings.view.innerHeight);
    }
  }

  /** Follows the line after the page's layout changed. A panel that floats, or whose line is hidden now, stays where it is. */
  public refresh(): void {
    const surroundings = this.measure();
    if (surroundings !== undefined && !this.isFloating) {
      this.attach(surroundings);
    }
  }

  /** Whether the shown panel covers this comment row, or sits on the side of its line where the row is. */
  public isInWayOf(commentRow: Element): boolean {
    if (this._root.hidden) {
      return false;
    }

    const isBelowOwnLine = !this.isFloating && !this._above && this.ownCommentRow() === commentRow;
    return isBelowOwnLine || this.overlaps(commentRow);
  }

  /** Moves the panel to the side of its line that is away from this comment row. A floating panel stays. */
  public yieldTo(commentRow: Element): void {
    this._yieldedTo = commentRow;
    const surroundings = this.measure();
    if (surroundings === undefined || this.isFloating) {
      return;
    }

    const commentBox = commentRow.getBoundingClientRect();
    this._above = surroundings.row.top < commentBox.top;
    this.apply();
  }

  /** Takes back `yieldTo` for a restored panel, unless the panel would cover the comment row again. */
  public settle(): void {
    const commentRow = this._yieldedTo;
    if (commentRow === undefined) {
      return;
    }

    this.arrange(this._anchor);
    if (this.overlaps(commentRow)) {
      this.yieldTo(commentRow);
    }
  }

  private get isFloating(): boolean {
    return this._root.classList.contains(PanelPlacer.FLOATING_CLASS);
  }

  private arrange(anchor: Element | undefined): void {
    this._openings++;
    this._anchor = anchor;
    this._yieldedTo = undefined;
    const surroundings = this.measure();
    const comments = surroundings?.comments;
    this._above = surroundings !== undefined && comments !== undefined && this._position.isTall(comments, surroundings.view.innerHeight);
    this.apply();
  }

  private flip(): void {
    this._above = !this._above;
    this._yieldedTo = undefined;
    this.apply();
  }

  private apply(): void {
    const surroundings = this.measure();
    if (surroundings === undefined) {
      this.float();
      return;
    }

    this.attach(surroundings);
    if (this._above) {
      this._height.grow(surroundings.row, surroundings.view.innerHeight);
      return;
    }

    this._height.release();
  }

  /** The boxes around the panel's place; `undefined` without a visible line. */
  private measure(): Surroundings | undefined {
    const view = this._root.ownerDocument.defaultView;
    const anchor = this._anchor;
    if (anchor === undefined || view === null) {
      return undefined;
    }

    const codeRow = this.codeRow(anchor);
    const row = codeRow.getBoundingClientRect();
    if (!this._position.isShown(row)) {
      return undefined;
    }

    const containerElement = anchor.closest(ForgejoSelectors.CODE_TABLE) ?? anchor.closest(ForgejoSelectors.FILE_BOX) ?? anchor;
    const container = containerElement.getBoundingClientRect();
    const commentBox = this.ownCommentRow()?.getBoundingClientRect();
    const comments = commentBox !== undefined && this._position.isShown(commentBox) ? commentBox : undefined;
    return { view, row, container, comments };
  }

  private codeRow(anchor: Element): Element {
    return anchor.closest(ForgejoSelectors.ROW) ?? anchor;
  }

  private ownCommentRow(): Element | undefined {
    if (this._anchor === undefined) {
      return undefined;
    }

    const codeRow = this.codeRow(this._anchor);
    return this._commentRows.below(codeRow);
  }

  private overlaps(commentRow: Element): boolean {
    const panelBox = this._root.getBoundingClientRect();
    const commentBox = commentRow.getBoundingClientRect();
    return this._position.overlaps(panelBox, commentBox);
  }

  private attach(surroundings: Surroundings): void {
    const placement = this.placement(surroundings);
    this._root.classList.remove(PanelPlacer.FLOATING_CLASS);
    this._root.classList.toggle(PanelPlacer.ABOVE_CLASS, this._above);
    this._root.style.top = `${placement.top}px`;
    this._root.style.left = `${placement.left}px`;
    this._root.style.width = `${placement.width}px`;
    this._flip.hidden = false;
    this._flip.textContent = this._above ? "↓" : "↑";
    const label = this._above ? "Move below the line" : "Move above the line";
    this._flip.title = label;
    this._flip.setAttribute("aria-label", label);
  }

  private placement(surroundings: Surroundings): PanelPlacementDto {
    const { view, row, container, comments } = surroundings;
    if (this._above) {
      return this._position.computeAbove(row, container, view.scrollX, view.scrollY, view.innerWidth);
    }

    return this._position.compute(comments ?? row, container, view.scrollX, view.scrollY, view.innerWidth);
  }

  /** Without a visible anchor (a PR thread, or a line of a collapsed file) the panel floats at the top right. */
  private float(): void {
    // An earlier line's inline placement would override the floating position.
    this._root.style.removeProperty("top");
    this._root.style.removeProperty("left");
    this._root.style.removeProperty("width");
    this._height.release();
    this._root.classList.remove(PanelPlacer.ABOVE_CLASS);
    this._root.classList.add(PanelPlacer.FLOATING_CLASS);
    this._flip.hidden = true;
  }
}
