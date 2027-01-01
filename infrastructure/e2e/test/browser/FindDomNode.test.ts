import assert from "node:assert";
import { describe, it } from "node:test";
import FindDomNode from "../../src/browser/FindDomNode";
import CreateDomTree from "./CreateDomTree";

describe("FindDomNode", function () {
  const tree = new CreateDomTree().run();

  it("finds an input in the host's shadow root by its type", function () {
    const find = new FindDomNode(CreateDomTree.HOST_CLASS);

    assert.strictEqual(find.input(tree, "password"), CreateDomTree.PASSWORD_ID);
  });

  it("doesn't find the page's own inputs", function () {
    const find = new FindDomNode(CreateDomTree.HOST_CLASS);

    assert.strictEqual(find.input(tree, "search"), undefined);
  });

  it("finds nothing while the host isn't in the page", function () {
    const find = new FindDomNode("other-host");

    assert.strictEqual(find.input(tree, "password"), undefined);
  });
});
