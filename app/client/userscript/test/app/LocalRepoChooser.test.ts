import assert from "node:assert";
import { describe, it } from "node:test";
import LocalRepoChooser from "../../src/app/LocalRepoChooser";
import CreateCapabilities from "./CreateCapabilities";

describe("LocalRepoChooser", function () {
  const chooser = new LocalRepoChooser();
  const a = new CreateCapabilities().clone(CreateCapabilities.CLONE_A);
  const b = new CreateCapabilities().clone(CreateCapabilities.CLONE_B);

  it("keeps the saved clone while it is offered", function () {
    assert.strictEqual(chooser.choose(b.id, [a, b]), b.id);
  });

  it("picks the only clone offered", function () {
    assert.strictEqual(chooser.choose(undefined, [a]), a.id);
  });

  it("replaces a saved clone that is gone by the only one offered", function () {
    assert.strictEqual(chooser.choose(b.id, [a]), a.id);
  });

  it("picks none of several without a saved one", function () {
    assert.strictEqual(chooser.choose(undefined, [a, b]), undefined);
  });

  it("picks none when none is offered", function () {
    assert.strictEqual(chooser.choose(a.id, []), undefined);
  });

  it("keeps the saved clone while the backend is unknown", function () {
    assert.strictEqual(chooser.choose(a.id, undefined), a.id);
  });
});
