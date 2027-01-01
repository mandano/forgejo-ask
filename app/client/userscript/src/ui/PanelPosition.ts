type Box = { top: number; bottom: number; left: number; width: number };

type PanelPlacementDto = { top: number; left: number; width: number };

/** Places the panel just below or above the anchor row, in page coordinates, kept inside the viewport width. */
export default class PanelPosition {
  public static readonly MAX_WIDTH = 760;
  private static readonly MARGIN = 16;
  public static readonly MIN_HEIGHT_ABOVE = 200;
  private static readonly GAP = 4;
  /** The panel's CSS `max-height: 70vh`. */
  private static readonly MAX_HEIGHT_SHARE = 0.7;
  /** Comments taller than this share of the viewport would push a panel below them too far from its line. */
  private static readonly TALL_SHARE = 0.6;

  /**
   * Whether the anchor row takes up space on the page. A row of a collapsed file is hidden and its
   * box is empty, so a panel placed by it would be squeezed to the minimum width at the page's top.
   */
  public isShown(anchor: Box): boolean {
    return anchor.width > 0 || anchor.bottom > anchor.top;
  }

  /** Whether the comments below a line are too tall to put the panel below them. */
  public isTall(comments: Box, viewportHeight: number): boolean {
    return comments.bottom - comments.top > viewportHeight * PanelPosition.TALL_SHARE;
  }

  /** Whether two boxes share some area. The empty box of a hidden or removed element overlaps nothing. */
  public overlaps(first: Box, second: Box): boolean {
    if (this.isEmpty(first) || this.isEmpty(second)) {
      return false;
    }

    const vertically = first.top < second.bottom && second.top < first.bottom;
    const horizontally = first.left < second.left + second.width && second.left < first.left + first.width;
    return vertically && horizontally;
  }

  public compute(anchor: Box, container: Box, scrollX: number, scrollY: number, viewportWidth: number): PanelPlacementDto {
    const available = Math.max(280, Math.min(container.width, viewportWidth) - 2 * PanelPosition.MARGIN);
    const width = Math.min(PanelPosition.MAX_WIDTH, available);
    const rightEdge = viewportWidth - PanelPosition.MARGIN - width;
    const left = Math.max(PanelPosition.MARGIN, Math.min(container.left + PanelPosition.MARGIN, rightEdge));

    return {
      top: Math.round(anchor.bottom + scrollY + PanelPosition.GAP),
      left: Math.round(left + scrollX),
      width: Math.round(width),
    };
  }

  /**
   * Like `compute`, but `top` is the line just above the anchor, where the panel's bottom edge goes:
   * the panel's CSS shifts it up by its own height, so it stays above the line while an answer grows.
   */
  public computeAbove(anchor: Box, container: Box, scrollX: number, scrollY: number, viewportWidth: number): PanelPlacementDto {
    const below = this.compute(anchor, container, scrollX, scrollY, viewportWidth);
    return { ...below, top: Math.round(anchor.top + scrollY - PanelPosition.GAP) };
  }

  /**
   * The height a panel above the anchor may take: the space between the viewport's top and the
   * anchor, capped like the panel's CSS. Otherwise a long answer would push the panel's header, and
   * its buttons, out of the viewport. Never less than `MIN_HEIGHT_ABOVE`, so a line near the top
   * still gets a usable panel.
   */
  public maxHeightAbove(anchor: Box, viewportHeight: number): number {
    const space = anchor.top - PanelPosition.GAP - PanelPosition.MARGIN;
    const cap = viewportHeight * PanelPosition.MAX_HEIGHT_SHARE;
    return Math.round(Math.max(PanelPosition.MIN_HEIGHT_ABOVE, Math.min(space, cap)));
  }

  private isEmpty(box: Box): boolean {
    return box.width <= 0 || box.bottom <= box.top;
  }
}

export type { Box, PanelPlacementDto };
