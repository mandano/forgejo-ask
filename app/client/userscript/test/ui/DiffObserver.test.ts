import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import type DecoratorInterface from "../../src/ui/DecoratorInterface";
import DiffObserver from "../../src/ui/DiffObserver";

class Decorator implements DecoratorInterface {
  public readonly roots: Element[] = [];

  public decorate(root: Element): void {
    this.roots.push(root);
  }
}

class Observer {
  public static last: Observer | undefined;
  public observed: { target: Node; options: MutationObserverInit | undefined } | undefined;
  public disconnected = false;

  public constructor(public readonly callback: MutationCallback) {
    Observer.last = this;
  }

  public observe(target: Node, options?: MutationObserverInit): void {
    this.observed = { target, options };
  }

  public disconnect(): void {
    this.disconnected = true;
  }

  public takeRecords(): MutationRecord[] {
    return [];
  }
}

describe("DiffObserver", function () {
  const { document } = parseHTML('<div id="diff-file-boxes"></div>');

  function root(): Element {
    const element = document.querySelector("#diff-file-boxes");
    if (element === null) {
      assert.fail("fixture should have a root");
    }
    return element;
  }

  it("decorates the root on start", function () {
    const decorator = new Decorator();

    new DiffObserver(Observer, decorator).start(root());

    assert.deepStrictEqual(decorator.roots, [root()]);
  });

  it("observes the subtree", function () {
    new DiffObserver(Observer, new Decorator()).start(root());

    const observed = Observer.last === undefined ? undefined : Observer.last.observed;
    if (observed === undefined) {
      assert.fail("the root should be observed");
    }
    assert.deepStrictEqual(observed.options, { childList: true, subtree: true });
  });

  it("decorates added elements but not text", function () {
    const decorator = new Decorator();
    const observer = new DiffObserver(Observer, decorator);
    const row = document.createElement("tr");
    const text = document.createTextNode("x");

    observer.onMutations([{ addedNodes: [row, text] }]);

    assert.deepStrictEqual(decorator.roots, [row]);
  });

  it("disconnects on stop", function () {
    const observer = new DiffObserver(Observer, new Decorator());
    observer.start(root());

    observer.stop();

    if (Observer.last === undefined) {
      assert.fail("an observer should exist");
    }
    assert.strictEqual(Observer.last.disconnected, true);
  });
});
