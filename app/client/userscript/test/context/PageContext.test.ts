import assert from "node:assert";
import { describe, it } from "node:test";
import DiffSourceContext from "../../src/context/DiffSourceContext";
import FileSourceContext from "../../src/context/FileSourceContext";
import ForgejoSelectors from "../../src/forgejo/ForgejoSelectors";
import AskButtons from "../../src/ui/AskButtons";
import PageAskButton from "../../src/ui/PageAskButton";
import ThreadBadge from "../../src/ui/ThreadBadge";
import DispatchClick from "../ui/DispatchClick";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";
import CreatePageContext from "./CreatePageContext";

describe("PageContext", function () {
  const createPage = new CreatePageContext();

  it("reads a PR's diff", function () {
    const context = createPage.run();

    assert.ok(context.source instanceof DiffSourceContext);
  });

  it("reads a file view's file", function () {
    const document = new CreateFileViewPage().run();
    const context = createPage.run({ document, pathname: "/spike/p11/src/branch/feat/x/src/lib/math.ts" });

    assert.ok(context.source instanceof FileSourceContext);
  });

  it("shares one source context", function () {
    const context = createPage.run();

    assert.ok(context.source === context.source);
  });

  it("shares one threads context", function () {
    const context = createPage.run();

    assert.ok(context.threads === context.threads);
  });

  it("shares one view context", function () {
    const context = createPage.run();

    assert.ok(context.view === context.view);
  });

  it("shares one controller context", function () {
    const context = createPage.run();

    assert.ok(context.controller === context.controller);
  });

  it("shares one page start context", function () {
    const context = createPage.run();

    assert.ok(context.startup === context.startup);
  });

  it("adds no page button to a PR page by default", function () {
    const context = createPage.run();
    const document = context.app.runtime.document;
    const root = document.querySelector(ForgejoSelectors.DIFF_ROOT);
    if (root === null) {
      assert.fail("the fixture should have a diff root");
    }

    context.start(root);

    assert.strictEqual(document.querySelectorAll(`.${PageAskButton.BUTTON_CLASS}`).length, 0);
  });

  it("adds the page button to a PR page when it is ticked", function () {
    const context = createPage.run();
    const settings = context.app.storage.settings;
    settings.save({ ...settings.load(), showPageButton: true });
    const document = context.app.runtime.document;
    const root = document.querySelector(ForgejoSelectors.DIFF_ROOT);
    if (root === null) {
      assert.fail("the fixture should have a diff root");
    }

    context.start(root);

    assert.strictEqual(document.querySelectorAll(`.${PageAskButton.BUTTON_CLASS}`).length, 1);
  });

  it("adds no file buttons to a PR page by default", function () {
    const context = createPage.run();
    const document = context.app.runtime.document;
    const root = document.querySelector(ForgejoSelectors.DIFF_ROOT);
    if (root === null) {
      assert.fail("the fixture should have a diff root");
    }

    context.start(root);

    assert.strictEqual(document.querySelectorAll(`.${AskButtons.FILE_BUTTON_CLASS}`).length, 0);
  });

  it("adds the file buttons to a PR page when they are ticked", function () {
    const context = createPage.run();
    const settings = context.app.storage.settings;
    settings.save({ ...settings.load(), showFileButtons: true });
    const document = context.app.runtime.document;
    const root = document.querySelector(ForgejoSelectors.DIFF_ROOT);
    if (root === null) {
      assert.fail("the fixture should have a diff root");
    }

    context.start(root);

    assert.strictEqual(document.querySelectorAll(`.${AskButtons.FILE_BUTTON_CLASS}`).length, 2);
  });

  it("opens every page's threads from the badge once started", function () {
    const context = createPage.run();
    const document = context.app.runtime.document;
    const root = document.querySelector(ForgejoSelectors.DIFF_ROOT);
    if (root === null) {
      assert.fail("the fixture should have a diff root");
    }
    context.start(root);
    context.view.badge.update([]);
    const entry = document.querySelector(`.${ThreadBadge.ALL_CLASS} button`);
    if (entry === null) {
      assert.fail("the badge should have the entry for every page's threads");
    }

    new DispatchClick().run(entry);

    assert.strictEqual(context.app.settingsUi.openThreads.isOpen, true);
  });
});
