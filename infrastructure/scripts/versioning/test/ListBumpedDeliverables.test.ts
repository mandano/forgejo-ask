import assert from "node:assert";
import { describe, it } from "node:test";
import ListBumpedDeliverables from "../src/ListBumpedDeliverables";
import ListDependents from "../src/ListDependents";
import ListLibraries from "../src/ListLibraries";
import CreateMonorepo from "./CreateMonorepo";

describe("ListBumpedDeliverables", function () {
  const workspaces = [
    CreateMonorepo.SHARED,
    CreateMonorepo.BACKEND,
    CreateMonorepo.USERSCRIPT,
    CreateMonorepo.EXTENSION,
    CreateMonorepo.CHROME,
  ];
  const listBumpedDeliverables = new ListBumpedDeliverables(
    new ListLibraries(workspaces),
    new ListDependents(workspaces),
  );

  it("bumps a changed deliverable", function () {
    const result = listBumpedDeliverables.run(new Set(["@x/backend"]));

    assert.deepStrictEqual(result, new Set(["@x/backend"]));
  });

  it("bumps a changed deliverable and the one that bundles it through a library", function () {
    const result = listBumpedDeliverables.run(new Set(["@x/userscript"]));

    assert.deepStrictEqual(result, new Set(["@x/userscript", "@x/chrome"]));
  });

  it("bumps every deliverable that depends on a changed library, but not the library", function () {
    const result = listBumpedDeliverables.run(new Set(["@x/shared"]));

    assert.deepStrictEqual(result, new Set(["@x/backend", "@x/userscript", "@x/chrome"]));
  });

  it("bumps only the deliverables of a library that depends on another library", function () {
    const result = listBumpedDeliverables.run(new Set(["@x/extension"]));

    assert.deepStrictEqual(result, new Set(["@x/chrome"]));
  });

  it("bumps a deliverable once when it changed and so did its library", function () {
    const result = listBumpedDeliverables.run(new Set(["@x/backend", "@x/shared"]));

    assert.deepStrictEqual(result, new Set(["@x/backend", "@x/userscript", "@x/chrome"]));
  });

  it("bumps nothing when nothing changed", function () {
    const result = listBumpedDeliverables.run(new Set());

    assert.deepStrictEqual(result, new Set());
  });
});
