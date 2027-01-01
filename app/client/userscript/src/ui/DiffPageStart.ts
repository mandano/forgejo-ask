import type ButtonPreferences from "../settings/ButtonPreferences";
import type DiffObserver from "./DiffObserver";
import type PageAskButton from "./PageAskButton";
import type PageStartInterface from "./PageStartInterface";
import type PageWatcherInterface from "./PageWatcherInterface";
import type ThreadIndicatorsInterface from "./ThreadIndicatorsInterface";

/**
 * Puts the line and file buttons on the diff, and the page button above it when it is ticked in the
 * settings, then shows the stored threads. From then on the panel stays clear of Forgejo's comment forms.
 */
export default class DiffPageStart implements PageStartInterface {
  public constructor(
    private readonly _observer: DiffObserver,
    private readonly _pageButton: PageAskButton,
    private readonly _indicators: ThreadIndicatorsInterface,
    private readonly _buttons: ButtonPreferences,
    private readonly _panelWatchers: PageWatcherInterface[],
  ) {}

  public start(root: Element): void {
    this._observer.start(root);
    if (this._buttons.showsPageButton()) {
      this._pageButton.install(root);
    }

    this._indicators.refresh();
    for (const watcher of this._panelWatchers) {
      watcher.start(root);
    }
  }
}
