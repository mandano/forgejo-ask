/** Clicks an element as the user would: with `isTrusted` true, which a page's scripts can't set. */
export default class DispatchUserClick {
  public run(element: Element): void {
    const view = element.ownerDocument.defaultView;
    if (view === null) {
      throw new Error("the document has no window");
    }

    const event = new view.Event("click");
    Object.defineProperty(event, "isTrusted", { value: true });
    element.dispatchEvent(event);
  }
}
