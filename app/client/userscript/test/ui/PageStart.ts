import type PageStartInterface from "../../src/ui/PageStartInterface";

/** Records the roots it was started on. */
export default class PageStart implements PageStartInterface {
  public readonly roots: Element[] = [];

  public start(root: Element): void {
    this.roots.push(root);
  }
}
