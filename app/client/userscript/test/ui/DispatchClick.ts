/** Clicks an element of a linkedom document. */
export default class DispatchClick {
  public run(element: Element): void {
    const view = element.ownerDocument.defaultView;
    if (view === null) {
      throw new Error("the document has no window");
    }

    const event = new view.Event("click");
    element.dispatchEvent(event);
  }
}
