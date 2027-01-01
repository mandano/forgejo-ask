import assert from "node:assert";
import { describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import OpenThread from "../../src/app/OpenThread";
import PromoteController from "../../src/app/PromoteController";
import CommentDraftBuilder from "../../src/comment/CommentDraftBuilder";
import type CommentFillResult from "../../src/comment/CommentFillResult";
import type ThreadDto from "../../src/threads/ThreadDto";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadSession from "../../src/threads/ThreadSession";
import CommentBox from "../comment/CommentBox";
import CreateThread from "../threads/CreateThread";
import Panel from "../ui/Panel";
import OpenThreadHost from "./OpenThreadHost";

type Setup = { controller: PromoteController; host: OpenThreadHost; box: CommentBox; panel: Panel; open: OpenThread };

describe("PromoteController", function () {
  const line = { side: "right" as const, number: 3 };

  function setup(result: CommentFillResult = "filled", thread: ThreadDto = new CreateThread().run(), withLine = true): Setup {
    const session = new ThreadSession(thread, new Clock(new Date("2026-12-18T10:00:00.000Z")), new ThreadModeRule());
    const target = withLine ? { filePath: "src/Greeter.ts", line } : { filePath: "src/Greeter.ts" };
    const open = new OpenThread(target, session);
    const host = new OpenThreadHost(open);
    const box = new CommentBox(result);
    const panel = new Panel();
    panel.show(undefined);
    const controller = new PromoteController(host, new CommentDraftBuilder(), box, panel);
    return { controller, host, box, panel, open };
  }

  async function settle(): Promise<void> {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }

  it("fills Forgejo's comment box on the thread's line with the last answer", async function () {
    const { controller, box } = setup();

    controller.onPromote();
    await settle();

    assert.deepStrictEqual(box.fills, [{ filePath: "src/Greeter.ts", line, text: "Because." }]);
  });

  it("closes the panel once the box is filled", async function () {
    const { controller, panel } = setup();

    controller.onPromote();
    await settle();

    assert.strictEqual(panel.visible, false);
  });

  it("keeps the panel of a thread opened meanwhile", async function () {
    const { controller, host, panel } = setup();

    controller.onPromote();
    host.openThread = undefined;
    await settle();

    assert.strictEqual(panel.visible, true);
  });

  it("explains a missing comment button", async function () {
    const { controller, host, panel } = setup("no-button");

    controller.onPromote();
    await settle();

    assert.deepStrictEqual([host.statuses, panel.visible], [[PromoteController.NO_BUTTON], true]);
  });

  it("explains a comment box that didn't open", async function () {
    const { controller, host } = setup("not-opened");

    controller.onPromote();
    await settle();

    assert.deepStrictEqual(host.statuses, [PromoteController.NOT_OPENED]);
  });

  it("explains that there is no answer yet", async function () {
    const { controller, host, box } = setup("filled", new CreateThread().run({ turns: [] }));

    controller.onPromote();
    await settle();

    assert.deepStrictEqual([host.statuses, box.fills], [[PromoteController.NO_ANSWER], []]);
  });

  it("ignores a file thread", async function () {
    const { controller, host, box } = setup("filled", new CreateThread().run(), false);

    controller.onPromote();
    await settle();

    assert.deepStrictEqual([host.statuses, box.fills], [[], []]);
  });

  it("ignores a PR thread", async function () {
    const { controller, host, box, open } = setup();
    host.openThread = new OpenThread({}, open.session);

    controller.onPromote();
    await settle();

    assert.deepStrictEqual([host.statuses, box.fills], [[], []]);
  });

  it("does nothing without an open thread", async function () {
    const { controller, host, box } = setup();
    host.openThread = undefined;

    controller.onPromote();
    await settle();

    assert.deepStrictEqual(box.fills, []);
  });
});
