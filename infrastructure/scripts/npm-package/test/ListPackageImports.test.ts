import assert from "node:assert";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import ListPackageImports from "../src/ListPackageImports";
import CreateRepository from "./CreateRepository";

describe("ListPackageImports", function () {
  const createRepository = new CreateRepository();

  afterEach(function () {
    createRepository.remove();
  });

  function list(bundle: string): string[] {
    const root = createRepository.run(bundle);
    const file = path.join(root, "app/backend/dist/main.mjs");
    return new ListPackageImports().run([file]);
  }

  it("lists static and dynamic imports", function () {
    assert.deepStrictEqual(list('import a from "a";\na();\nawait import("b");\n'), ["a", "b"]);
  });

  it("names the package of a deep import", function () {
    assert.deepStrictEqual(list('import a from "a/deep/file.js";\nimport b from "@x/b/core";\na(b);\n'), ["@x/b", "a"]);
  });

  it("leaves Node's modules out", function () {
    assert.deepStrictEqual(list('import fs from "node:fs";\nimport path from "path";\nfs(path);\n'), []);
  });
});
