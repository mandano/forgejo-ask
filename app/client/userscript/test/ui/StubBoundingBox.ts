/** Gives an element a layout box: linkedom has no layout and reports every box as empty, like a hidden element's. */
export default class StubBoundingBox {
  public run(element: Element, top: number, left: number, width: number, height: number): void {
    const rect: DOMRect = {
      x: left,
      y: top,
      top,
      left,
      width,
      height,
      right: left + width,
      bottom: top + height,
      toJSON(): object {
        return { top, left, width, height };
      },
    };
    Object.defineProperty(element, "getBoundingClientRect", {
      // A test may move the element later.
      configurable: true,
      value: function (): DOMRect {
        return rect;
      },
    });
  }
}
