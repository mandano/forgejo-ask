import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";

describe("FileSystem", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const fileSystem = new FileSystem();
  let directory: string;

  beforeEach(function () {
    directory = createTemporaryDirectory.run();
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("reads a file as UTF-8 text", function () {
    const file = path.join(directory, "a.txt");
    fs.writeFileSync(file, "grün\n");

    assert.strictEqual(fileSystem.readText(file), "grün\n");
  });

  it("says that an existing file exists", function () {
    const file = path.join(directory, "a.txt");
    fs.writeFileSync(file, "1");

    assert.strictEqual(fileSystem.exists(file), true);
  });

  it("says that a missing file doesn't exist", function () {
    const file = path.join(directory, "missing.txt");

    assert.strictEqual(fileSystem.exists(file), false);
  });

  it("writes a file", function () {
    const file = path.join(directory, "a.txt");

    fileSystem.writeText(file, "written\n");

    assert.strictEqual(fs.readFileSync(file, "utf8"), "written\n");
  });
});
