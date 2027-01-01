import assert from "node:assert";
import { describe, it } from "node:test";
import ListDependents from "../src/ListDependents";
import type Workspace from "../src/Workspace";

describe("ListDependents", function () {
  const shared: Workspace = { directory: "app/shared", name: "@x/shared", dependencies: [], isLibrary: true };
  const backend: Workspace = { directory: "app/backend", name: "@x/backend", dependencies: ["@x/shared"], isLibrary: false };
  const extension: Workspace = { directory: "app/client/extension/common", name: "@x/extension", dependencies: ["@x/shared"], isLibrary: true };
  const chrome: Workspace = { directory: "app/client/extension/chrome", name: "@x/chrome", dependencies: ["@x/extension"], isLibrary: false };

  it("returns the workspaces that depend on it directly", function () {
    const result = new ListDependents([shared, backend]).run("@x/shared");

    assert.deepStrictEqual(result, new Set(["@x/backend"]));
  });

  it("returns the workspaces that depend on it through another workspace", function () {
    const result = new ListDependents([shared, backend, extension, chrome]).run("@x/shared");

    assert.deepStrictEqual(result, new Set(["@x/backend", "@x/extension", "@x/chrome"]));
  });

  it("returns none for a workspace nothing depends on", function () {
    const result = new ListDependents([shared, backend]).run("@x/backend");

    assert.deepStrictEqual(result, new Set());
  });

  it("stops at a dependency cycle", function () {
    const first: Workspace = { directory: "app/first", name: "@x/first", dependencies: ["@x/second"], isLibrary: false };
    const second: Workspace = { directory: "app/second", name: "@x/second", dependencies: ["@x/first"], isLibrary: false };

    const result = new ListDependents([first, second]).run("@x/first");

    assert.deepStrictEqual(result, new Set(["@x/second"]));
  });
});
