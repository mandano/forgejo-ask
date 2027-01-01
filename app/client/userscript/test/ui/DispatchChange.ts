/**
 * Selects an option of a select and fires `change`, as picking it does, in a linkedom document.
 * linkedom's `select.value` can't be set, so the option is selected instead. An unknown value leaves the selection as it is.
 */
export default class DispatchChange {
  public run(select: HTMLSelectElement, value: string): void {
    const view = select.ownerDocument.defaultView;
    if (view === null) {
      throw new Error("the document has no window");
    }

    // linkedom's `selected` setter deselects the other options itself, even when set to false.
    for (const option of select.querySelectorAll("option")) {
      if (option.value === value) {
        option.selected = true;
      }
    }
    const event = new view.Event("change");
    select.dispatchEvent(event);
  }
}
