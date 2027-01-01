import type PageStartInterface from "../ui/PageStartInterface";
import type ThreadRelocationInterface from "./ThreadRelocationInterface";

/**
 * Starts a page, then moves its line threads to where their lines are now. Behind `GatedPageStart` on a
 * file view, so a backend that doesn't answer about files (or can't be reached) leaves the page as it
 * is: no file is loaded and no thread or badge is shown.
 */
export default class RelocatingPageStart implements PageStartInterface {
  public constructor(
    private readonly _start: PageStartInterface,
    private readonly _relocation: ThreadRelocationInterface,
  ) {}

  public start(root: Element): void {
    this._start.start(root);
    void this._relocation.run();
  }
}
