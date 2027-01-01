import assert from "node:assert";
import { describe, it } from "node:test";
import CreatePageContext from "./CreatePageContext";

describe("ControllerContext", function () {
  const createPage = new CreatePageContext();

  it("shares one thread modes", function () {
    const context = createPage.run().controller;

    assert.ok(context.modes === context.modes);
  });

  it("shares one thread models", function () {
    const context = createPage.run().controller;

    assert.ok(context.models === context.models);
  });

  it("shares one controller", function () {
    const context = createPage.run().controller;

    assert.ok(context.controller === context.controller);
  });

  it("shares one promote controller", function () {
    const context = createPage.run().controller;

    assert.ok(context.promoter === context.promoter);
  });
});
