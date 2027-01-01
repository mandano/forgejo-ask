import type PanelPosition from "./PanelPosition";
import type { Box } from "./PanelPosition";

/**
 * The height limit of a panel above its line. It starts at the space the viewport has there, so the
 * panel's header stays in view, and only grows: once scrolling made room, the panel keeps the height
 * it gained, also when it moves below its line and back. Below its line only the CSS limits it.
 */
export default class PanelHeight {
  private _limit = 0;

  public constructor(
    private readonly _root: HTMLElement,
    private readonly _position: PanelPosition,
  ) {}

  /** Forgets the height gained so far, for a newly opened panel. */
  public reset(): void {
    this._limit = 0;
    this.release();
  }

  /** Limits the panel to the space above the row, or to the height it already gained if that is more. */
  public grow(row: Box, viewportHeight: number): void {
    const space = this._position.maxHeightAbove(row, viewportHeight);
    this._limit = Math.max(this._limit, space);
    this._root.style.maxHeight = `${this._limit}px`;
  }

  /** Leaves the limit to the CSS, but remembers the height gained. */
  public release(): void {
    this._root.style.removeProperty("max-height");
  }
}
