import type PageWatcherInterface from "../../src/ui/PageWatcherInterface";

/** Records the roots it was started with. */
export default class PageWatcher implements PageWatcherInterface {
  public readonly roots: Element[] = [];

  public start(root: Element): void {
    this.roots.push(root);
  }
}
