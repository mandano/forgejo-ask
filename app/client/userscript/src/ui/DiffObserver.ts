import type DecoratorInterface from "./DecoratorInterface";

type ObserverConstructor = new (callback: MutationCallback) => MutationObserver;

/**
 * Watches the diff root, which Forgejo never replaces, and decorates whatever "Show more",
 * "Load diff" or a context expansion adds below it.
 */
export default class DiffObserver {
  private _observer: MutationObserver | undefined;

  public constructor(
    private readonly _Observer: ObserverConstructor,
    private readonly _decorator: DecoratorInterface,
  ) {}

  public start(root: Element): void {
    this._decorator.decorate(root);
    this._observer = new this._Observer((records) => this.onMutations(records));
    this._observer.observe(root, { childList: true, subtree: true });
  }

  public stop(): void {
    this._observer?.disconnect();
    this._observer = undefined;
  }

  public onMutations(records: Iterable<{ addedNodes: Iterable<Node> }>): void {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (this.isElement(node)) {
          this._decorator.decorate(node);
        }
      }
    }
  }

  private isElement(node: Node): node is Element {
    return node.nodeType === 1;
  }
}
