import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import WriteChangeset from "../src/WriteChangeset";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";

describe("WriteChangeset", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  let directory: string;
  let writeChangeset: WriteChangeset;

  beforeEach(function () {
    directory = createTemporaryDirectory.run();
    writeChangeset = new WriteChangeset(directory, new FileSystem());
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("names the file auto-<id>.md", function () {
    const result = writeChangeset.run("3cf0061", new Set(["@x/userscript"]));

    assert.strictEqual(result, path.join(directory, "auto-3cf0061.md"));
  });

  it("writes a sorted patch bump per package and an empty summary", function () {
    const file = writeChangeset.run("3cf0061", new Set(["@x/userscript", "@x/backend"]));

    const result = fs.readFileSync(file, "utf8");
    assert.strictEqual(result, '---\n"@x/backend": patch\n"@x/userscript": patch\n---\n\n');
  });
});
