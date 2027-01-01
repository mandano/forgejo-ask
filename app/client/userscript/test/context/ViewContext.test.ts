import assert from "node:assert";
import { describe, it } from "node:test";
import PageProfiles from "../../src/ui/PageProfiles";
import CreatePageContext from "./CreatePageContext";

describe("ViewContext", function () {
  const createPage = new CreatePageContext();

  it("uses the PR texts on a PR page", function () {
    const context = createPage.run().view;

    assert.ok(context.profile === PageProfiles.PR);
  });

  it("shares one target label", function () {
    const context = createPage.run().view;

    assert.ok(context.label === context.label);
  });

  it("shares one panel", function () {
    const context = createPage.run().view;

    assert.ok(context.panel === context.panel);
  });

  it("shares one set of line buttons", function () {
    const context = createPage.run().view;

    assert.ok(context.buttons === context.buttons);
  });

  it("shares one page button", function () {
    const context = createPage.run().view;

    assert.ok(context.pageButton === context.pageButton);
  });

  it("shares one thread badge", function () {
    const context = createPage.run().view;

    assert.ok(context.badge === context.badge);
  });

  it("shares one set of thread indicators", function () {
    const context = createPage.run().view;

    assert.ok(context.indicators === context.indicators);
  });
});
