import type PageWatcherInterface from "./PageWatcherInterface";
import type PanelPlacer from "./PanelPlacer";

/** Lets a panel above its line grow when scrolling makes room there. Browsers send at most one scroll event per frame. */
export default class PanelScrollWatcher implements PageWatcherInterface {
  public constructor(
    private readonly _target: EventTarget,
    private readonly _placer: PanelPlacer,
  ) {}

  public start(): void {
    this._target.addEventListener("scroll", () => this._placer.grow());
  }
}
