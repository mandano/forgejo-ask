import assert from "node:assert";
import { describe, it } from "node:test";
import CreatePageContext from "./CreatePageContext";

describe("LockedPageContext", function () {
  const createPage = new CreatePageContext();

  it("shares one dialog", function () {
    const context = createPage.run().startup.locked;

    assert.ok(context.dialog === context.dialog);
  });

  it("shares one gate", function () {
    const context = createPage.run().startup.locked;

    assert.ok(context.gate === context.gate);
  });

  it("adds nothing to the page before it is started", function () {
    const page = createPage.run();
    const body = page.app.runtime.document.body;
    const before = body.children.length;

    assert.ok(page.startup.locked.gate);

    assert.strictEqual(body.children.length, before);
  });
});
