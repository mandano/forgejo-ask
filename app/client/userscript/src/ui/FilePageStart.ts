import type DecoratorInterface from "./DecoratorInterface";
import type PageStartInterface from "./PageStartInterface";
import type PageWatcherInterface from "./PageWatcherInterface";
import type ThreadIndicatorsInterface from "./ThreadIndicatorsInterface";

/**
 * Puts the line buttons and "Ask about this file" on a file view, then shows the stored threads.
 * Nothing in a file view loads later, so one pass is enough. Forgejo's own line menu moves between
 * rows on click, but it never replaces a code cell, so the buttons stay. A file view has no comment
 * forms either, so the panel only needs to follow the scrolling.
 */
export default class FilePageStart implements PageStartInterface {
  public constructor(
    private readonly _buttons: DecoratorInterface,
    private readonly _indicators: ThreadIndicatorsInterface,
    private readonly _panelWatcher: PageWatcherInterface,
  ) {}

  public start(root: Element): void {
    this._buttons.decorate(root);
    this._indicators.refresh();
    this._panelWatcher.start(root);
  }
}
