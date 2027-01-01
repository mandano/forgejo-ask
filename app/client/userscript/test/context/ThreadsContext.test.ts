import assert from "node:assert";
import { describe, it } from "node:test";
import CreatePageContext from "./CreatePageContext";

describe("ThreadsContext", function () {
  const createPage = new CreatePageContext();

  it("shares one thread repository", function () {
    const context = createPage.run().threads;

    assert.ok(context.repository === context.repository);
  });

  it("shares one thread lifecycle", function () {
    const context = createPage.run().threads;

    assert.ok(context.lifecycle === context.lifecycle);
  });

  it("shares one target matcher", function () {
    const context = createPage.run().threads;

    assert.ok(context.matcher === context.matcher);
  });
});
