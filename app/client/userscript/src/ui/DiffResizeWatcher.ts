import type PageWatcherInterface from "./PageWatcherInterface";
import type PanelPlacer from "./PanelPlacer";

type ResizeObserverConstructor = new (callback: ResizeObserverCallback) => ResizeObserver;

/**
 * Keeps the panel at its line when the diff changes its size: a comment form opens, grows while the
 * user types, or closes, or more lines load.
 */
export default class DiffResizeWatcher implements PageWatcherInterface {
  private _observer: ResizeObserver | undefined;

  public constructor(
    private readonly _Observer: ResizeObserverConstructor,
    private readonly _placer: PanelPlacer,
  ) {}

  public start(root: Element): void {
    this._observer = new this._Observer(() => this._placer.refresh());
    this._observer.observe(root);
  }

  public stop(): void {
    this._observer?.disconnect();
    this._observer = undefined;
  }
}
