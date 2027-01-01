import assert from "node:assert";
import { describe, it } from "node:test";
import PrPageStart from "../../src/app/PrPageStart";
import CreatePageContext from "./CreatePageContext";

describe("PageStartContext", function () {
  const createPage = new CreatePageContext();

  it("starts a PR page at once", function () {
    const context = createPage.run().startup;

    assert.ok(context.pageStart instanceof PrPageStart);
  });

  it("shares one thread relocation", function () {
    const context = createPage.run().startup;

    assert.ok(context.relocation === context.relocation);
  });

  it("shares one button preferences", function () {
    const context = createPage.run().startup;

    assert.ok(context.buttonPreferences === context.buttonPreferences);
  });

  it("shares one locked page context", function () {
    const context = createPage.run().startup;

    assert.ok(context.locked === context.locked);
  });

  it("shares one page start", function () {
    const context = createPage.run().startup;

    assert.ok(context.pageStart === context.pageStart);
  });
});
