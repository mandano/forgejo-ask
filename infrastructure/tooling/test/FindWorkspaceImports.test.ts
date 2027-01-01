import assert from "node:assert";
import { describe, it } from "node:test";
import FindWorkspaceImports from "./FindWorkspaceImports";

describe("FindWorkspaceImports", function () {
  const find = new FindWorkspaceImports(["@forgejo-ask/shared", "@forgejo-ask/extension", "userscript"]);

  it("finds the package of a default import", function () {
    const names = find.run('import AskProtocol from "@forgejo-ask/shared/AskProtocol";');

    assert.deepStrictEqual(names, new Set(["@forgejo-ask/shared"]));
  });

  it("finds the package of a type import in single quotes", function () {
    const names = find.run("import type Thread from '@forgejo-ask/extension/Thread';");

    assert.deepStrictEqual(names, new Set(["@forgejo-ask/extension"]));
  });

  it("finds the package of a re-export and of a dynamic import", function () {
    const text = 'export { a } from "@forgejo-ask/shared/a";\nconst b = await import("@forgejo-ask/extension/b");';

    const names = find.run(text);

    assert.deepStrictEqual(names, new Set(["@forgejo-ask/shared", "@forgejo-ask/extension"]));
  });

  it("finds a package imported without a subpath", function () {
    const names = find.run('import shared from "@forgejo-ask/shared";');

    assert.deepStrictEqual(names, new Set(["@forgejo-ask/shared"]));
  });

  it("finds a package without a scope", function () {
    const names = find.run('import type ValueStoreInterface from "userscript/settings/ValueStoreInterface";');

    assert.deepStrictEqual(names, new Set(["userscript"]));
  });

  it("doesn't take a path in a string for an import", function () {
    const names = find.run('const folder = "userscript/dist";');

    assert.deepStrictEqual(names, new Set());
  });

  it("finds nothing in a file without workspace imports", function () {
    const names = find.run('import fs from "node:fs";');

    assert.deepStrictEqual(names, new Set());
  });
});
