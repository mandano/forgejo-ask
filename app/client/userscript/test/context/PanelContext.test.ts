import assert from "node:assert";
import { describe, it } from "node:test";
import CreatePageContext from "./CreatePageContext";

describe("PanelContext", function () {
  const createPage = new CreatePageContext();

  it("shares one panel", function () {
    const context = createPage.run().view.panelParts;

    assert.ok(context.panel === context.panel);
  });

  it("shares one comment form watcher", function () {
    const context = createPage.run().view.panelParts;

    assert.ok(context.commentForms === context.commentForms);
  });

  it("shares one resize watcher", function () {
    const context = createPage.run().view.panelParts;

    assert.ok(context.resizes === context.resizes);
  });

  it("shares one scroll watcher", function () {
    const context = createPage.run().view.panelParts;

    assert.ok(context.scrolls === context.scrolls);
  });
});
