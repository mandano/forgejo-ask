/** Watches nothing by itself; `report()` tells every observer still connected to an element that it changed its size. */
export default class ResizeObserver {
  private static readonly _connected = new WeakMap<Element, Set<ResizeObserver>>();

  private readonly _elements: Element[] = [];

  public constructor(private readonly _callback: ResizeObserverCallback) {}

  public static report(element: Element): void {
    for (const observer of ResizeObserver._connected.get(element) ?? []) {
      observer._callback([], observer);
    }
  }

  public observe(element: Element): void {
    const observers = ResizeObserver._connected.get(element) ?? new Set();
    observers.add(this);
    this._elements.push(element);
    ResizeObserver._connected.set(element, observers);
  }

  public unobserve(element: Element): void {
    ResizeObserver._connected.get(element)?.delete(this);
  }

  public disconnect(): void {
    for (const element of this._elements.splice(0)) {
      this.unobserve(element);
    }
  }
}
