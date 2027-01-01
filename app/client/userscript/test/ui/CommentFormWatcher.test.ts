import assert from "node:assert";
import { describe, it } from "node:test";
import { setImmediate } from "node:timers/promises";
import CommentRowFinder from "../../src/forgejo/CommentRowFinder";
import Poller from "../../src/timing/Poller";
import CommentFormWatcher from "../../src/ui/CommentFormWatcher";
import CreateCommentPage from "../forgejo/CreateCommentPage";
import ForgejoCommentForms from "../forgejo/ForgejoCommentForms";
import Timer from "../timing/Timer";
import CommentFormListener from "./CommentFormListener";
import StubBoundingBox from "./StubBoundingBox";

describe("CommentFormWatcher", function () {
  const PLUS = '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="2"]';

  /** `loads`: whether the server answers with the form while the watcher waits. */
  function setup(loads: boolean): { view: Window & typeof globalThis; listener: CommentFormListener } {
    const view = new CreateCommentPage().run();
    const document = view.document;
    const forms = new ForgejoCommentForms(document);
    const timer = new Timer(function () {
      if (!loads) {
        return;
      }
      forms.respond();
      for (const form of document.querySelectorAll("form:not(.tw-hidden)")) {
        new StubBoundingBox().run(form, 100, 0, 900, 200);
      }
    });
    const listener = new CommentFormListener();
    const watcher = new CommentFormWatcher(new CommentRowFinder(), new Poller(timer, 100, 3), listener);
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture should have a diff root");
    }
    watcher.start(root);
    return { view, listener };
  }

  async function click(view: Window & typeof globalThis, selector: string): Promise<void> {
    const button = view.document.querySelector(selector);
    if (!(button instanceof view.HTMLElement)) {
      assert.fail(`fixture should have ${selector}`);
    }
    button.click();
    await setImmediate();
  }

  it("tells about the form a + button opened, once it has loaded", async function () {
    const { view, listener } = setup(true);

    await click(view, PLUS);

    assert.strictEqual(listener.rows.length, 1);
  });

  it("tells about the form a Reply button showed", async function () {
    const { view, listener } = setup(true);

    await click(view, "button.comment-form-reply");

    assert.strictEqual(listener.rows.length, 1);
  });

  it("tells about the click before the form has loaded", async function () {
    const { view, listener } = setup(false);

    await click(view, PLUS);

    assert.strictEqual(listener.requests, 1);
  });

  it("says nothing about a form that never loads", async function () {
    const { view, listener } = setup(false);

    await click(view, PLUS);

    assert.strictEqual(listener.rows.length, 0);
  });

  it("ignores other clicks in the diff", async function () {
    const { view, listener } = setup(true);

    await click(view, "code.code-inner");

    assert.strictEqual(listener.rows.length, 0);
  });
});
