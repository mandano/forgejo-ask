import assert from "node:assert";
import { describe, it } from "node:test";
import CommentTextMerger from "../../src/comment/CommentTextMerger";
import CommentBox from "../../src/forgejo/CommentBox";
import CommentButtonLocator from "../../src/forgejo/CommentButtonLocator";
import CommentFormFinder from "../../src/forgejo/CommentFormFinder";
import DiffRowReader from "../../src/forgejo/DiffRowReader";
import Poller from "../../src/timing/Poller";
import Timer from "../timing/Timer";
import CreateCommentPage from "./CreateCommentPage";
import ForgejoCommentForms from "./ForgejoCommentForms";

type Setup = { view: Window & typeof globalThis; box: CommentBox; forms: ForgejoCommentForms; timer: Timer };

describe("CommentBox", function () {
  const added = { side: "right" as const, number: 2 };
  const discussed = { side: "right" as const, number: 3 };

  const NEVER = Number.POSITIVE_INFINITY;

  /** `respondAfter`: how many polls pass before Forgejo's form arrives; `NEVER` for never. */
  function setup(respondAfter = 1): Setup {
    const view = new CreateCommentPage().run();
    const forms = new ForgejoCommentForms(view.document);
    const timer = new Timer(function () {
      if (timer.waits.length === respondAfter) {
        forms.respond();
      }
    });
    const finder = new CommentFormFinder(view);
    const locator = new CommentButtonLocator(view, new DiffRowReader());
    const box = new CommentBox(view, locator, finder, new Poller(timer, 100, 5), new CommentTextMerger());
    return { view, box, forms, timer };
  }

  function textarea(view: Window & typeof globalThis, line: number): HTMLTextAreaElement {
    const button = view.document.querySelector(`[data-path="src/Greeter.ts"] [data-side="right"][data-idx="${line}"]`);
    const found = button?.closest("tr")?.nextElementSibling?.querySelector('textarea[name="content"]');
    if (!(found instanceof view.HTMLTextAreaElement)) {
      throw new Error("the comment box should be open");
    }
    return found;
  }

  it("opens the form with Forgejo's + button", async function () {
    const { box, forms } = setup();

    await box.fill("src/Greeter.ts", added, "Draft.");

    assert.strictEqual(forms.plusClicks, 1);
  });

  it("waits for the form and types the draft into it", async function () {
    const { view, box } = setup(3);

    const result = await box.fill("src/Greeter.ts", added, "Draft.");

    assert.deepStrictEqual([result, textarea(view, 2).value], ["filled", "Draft."]);
  });

  it("keeps what is already typed in the box", async function () {
    const { view, box } = setup();
    await box.fill("src/Greeter.ts", added, "First.");

    await box.fill("src/Greeter.ts", added, "Second.");

    assert.strictEqual(textarea(view, 2).value, "First.\n\nSecond.");
  });

  it("tells Forgejo's editor about the change", async function () {
    const { view, box } = setup();
    const inputs: string[] = [];
    view.document.addEventListener("input", function (event) {
      const target = event.target;
      inputs.push(target instanceof view.HTMLTextAreaElement ? target.value : "");
    });

    await box.fill("src/Greeter.ts", added, "Draft.");

    assert.deepStrictEqual(inputs, ["Draft."]);
  });

  it("focuses the box", async function () {
    const { view, box } = setup(NEVER);
    // linkedom keeps no `activeElement` and only dispatches a non-bubbling `focus` event, so listen
    // on the conversation's reply box, which is on the page before the click.
    const replyBox = textarea(view, 3);
    let focuses = 0;
    replyBox.addEventListener("focus", function () {
      focuses++;
    });

    await box.fill("src/Greeter.ts", discussed, "Draft.");

    assert.strictEqual(focuses, 1);
  });

  it("replies to an existing conversation instead of using +", async function () {
    const { view, box, forms } = setup(NEVER);

    const result = await box.fill("src/Greeter.ts", discussed, "Draft.");

    assert.deepStrictEqual([result, forms.replyClicks, forms.plusClicks, textarea(view, 3).value], ["filled", 1, 0, "Draft."]);
  });

  it("reports a missing + button", async function () {
    const { box } = setup();

    assert.strictEqual(await box.fill("src/Greeter.ts", { side: "right", number: 40 }, "Draft."), "no-button");
  });

  it("reports a form that never opens", async function () {
    const { box, timer } = setup(NEVER);

    const result = await box.fill("src/Greeter.ts", added, "Draft.");

    assert.deepStrictEqual([result, timer.waits.length], ["not-opened", 4]);
  });
});
