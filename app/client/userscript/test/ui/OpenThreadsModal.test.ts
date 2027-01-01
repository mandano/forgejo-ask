import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import OpenThreadsForm from "../../src/app/OpenThreadsForm";
import OpenThreadsModal from "../../src/ui/OpenThreadsModal";
import OpenThreadsModalBuilder from "../../src/ui/OpenThreadsModalBuilder";
import CreateOpenThreadsList from "../threads/CreateOpenThreadsList";
import CreateThread from "../threads/CreateThread";
import CreateOpenThreadsViewFactory from "./CreateOpenThreadsViewFactory";
import DispatchClick from "./DispatchClick";
import ModalHost from "./ModalHost";
import ThreadsRemovedListener from "./ThreadsRemovedListener";

type ModalSetup = ReturnType<CreateOpenThreadsList["run"]> & {
  document: Document;
  modal: OpenThreadsModal;
  listener: ThreadsRemovedListener;
};

// The popup holds linkedom nodes: assert on texts and comparisons, never on the nodes (a failing diff can run out of memory).
describe("OpenThreadsModal", function () {
  const createThread = new CreateThread();

  function setup(): ModalSetup {
    const { document } = parseHTML("<html><body></body></html>");
    const lists = new CreateOpenThreadsList().run();
    const views = new CreateOpenThreadsViewFactory().run();
    const form = new OpenThreadsForm(lists.list, views);
    const modal = new OpenThreadsModal(document, new ModalHost(document), new OpenThreadsModalBuilder(document), form);
    const listener = new ThreadsRemovedListener();
    modal.listen(listener);
    // The PR thread changed last, so it is the first row.
    lists.store.save(CreateOpenThreadsList.PR_KEY, createThread.run({ sessionId: "session-1", mode: "checkout", updatedAt: "2026-12-21T10:00:00.000Z" }));
    lists.store.save(CreateOpenThreadsList.COMMIT_KEY, createThread.run());
    return { ...lists, document, modal, listener };
  }

  function popup(document: Document): Element {
    const host = document.querySelector(".test-modal-host");
    if (host === null) {
      throw new Error("the popup should be open");
    }
    return host;
  }

  /** The first button with the text. */
  function button(document: Document, text: string): HTMLButtonElement {
    for (const candidate of popup(document).querySelectorAll("button")) {
      if (candidate.textContent === text) {
        return candidate;
      }
    }
    throw new Error(`the popup should have a "${text}" button`);
  }

  function rowCount(document: Document): number {
    return popup(document).querySelectorAll("li").length;
  }

  function pressEscape(document: Document): void {
    const dialog = popup(document).querySelector(".dialog");
    const view = document.defaultView;
    if (dialog === null || view === null) {
      throw new Error("the popup should have a dialog");
    }
    // linkedom has no KeyboardEvent, so the key is set on a plain event.
    const event = Object.assign(new view.Event("keydown", { cancelable: true }), { key: "Escape" });
    dialog.dispatchEvent(event);
  }

  it("is not in the page before it opens", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelector(".test-modal-host"), null);
  });

  it("opens with every stored thread", function () {
    const { document, modal } = setup();

    modal.onOpenThreads();

    assert.deepStrictEqual([modal.isOpen, rowCount(document)], [true, 2]);
  });

  it("opens only once when asked twice", function () {
    const { document, modal } = setup();

    modal.onOpenThreads();
    modal.onOpenThreads();

    assert.strictEqual(document.querySelectorAll(".test-modal-host").length, 1);
  });

  it("resolves a row's thread and shows the rest", function () {
    const { document, modal, store } = setup();
    modal.onOpenThreads();

    new DispatchClick().run(button(document, "Resolve"));

    assert.deepStrictEqual([rowCount(document), store.keys("forgejo-ask:").length], [1, 1]);
  });

  it("queues the resolved thread's backend session", function () {
    const { document, modal, resolves } = setup();
    modal.onOpenThreads();

    new DispatchClick().run(button(document, "Resolve"));

    assert.deepStrictEqual(resolves.added, ["session-1"]);
  });

  it("tells the page which thread was resolved", function () {
    const { document, modal, listener } = setup();
    modal.onOpenThreads();

    new DispatchClick().run(button(document, "Resolve"));

    assert.deepStrictEqual(listener.removed, [[CreateOpenThreadsList.PR_KEY]]);
  });

  it("asks before clearing", function () {
    const { document, modal, store } = setup();
    modal.onOpenThreads();

    new DispatchClick().run(button(document, "Clear all"));

    assert.deepStrictEqual([store.keys("forgejo-ask:").length, button(document, "Delete all").textContent], [2, "Delete all"]);
  });

  it("clears every thread on the second click", function () {
    const { document, modal, store } = setup();
    modal.onOpenThreads();
    new DispatchClick().run(button(document, "Clear all"));

    new DispatchClick().run(button(document, "Delete all"));

    assert.deepStrictEqual([store.keys("forgejo-ask:").length, rowCount(document), modal.isOpen], [0, 0, true]);
  });

  it("tells the page every cleared key", function () {
    const { document, modal, listener } = setup();
    modal.onOpenThreads();
    new DispatchClick().run(button(document, "Clear all"));

    new DispatchClick().run(button(document, "Delete all"));

    const keys = listener.removed[0] ?? [];
    assert.deepStrictEqual(keys.toSorted(), [CreateOpenThreadsList.COMMIT_KEY, CreateOpenThreadsList.PR_KEY].toSorted());
  });

  it("keeps the threads when clearing is cancelled", function () {
    const { document, modal, store } = setup();
    modal.onOpenThreads();
    new DispatchClick().run(button(document, "Clear all"));

    new DispatchClick().run(button(document, "Cancel"));

    assert.deepStrictEqual([store.keys("forgejo-ask:").length, button(document, "Clear all").textContent], [2, "Clear all"]);
  });

  it("closes and leaves nothing in the page", function () {
    const { document, modal } = setup();
    modal.onOpenThreads();

    new DispatchClick().run(button(document, "Close"));

    assert.deepStrictEqual([modal.isOpen, document.body.children.length], [false, 0]);
  });

  it("closes on Escape", function () {
    const { document, modal } = setup();
    modal.onOpenThreads();

    pressEscape(document);

    assert.deepStrictEqual([modal.isOpen, document.body.children.length], [false, 0]);
  });

  it("asks afresh after it is opened again", function () {
    const { document, modal } = setup();
    modal.onOpenThreads();
    new DispatchClick().run(button(document, "Clear all"));
    pressEscape(document);

    modal.onOpenThreads();

    assert.strictEqual(button(document, "Clear all").textContent, "Clear all");
  });
});
