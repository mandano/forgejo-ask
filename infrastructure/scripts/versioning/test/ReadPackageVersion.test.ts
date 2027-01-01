import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import ReadPackageVersion from "../src/ReadPackageVersion";
import type Workspace from "../src/Workspace";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";
import WriteFiles from "./WriteFiles";

describe("ReadPackageVersion", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const writeFiles = new WriteFiles();
  const backend: Workspace = { directory: "app/backend", name: "@x/backend", dependencies: [], isLibrary: false };
  let root: string;
  let readPackageVersion: ReadPackageVersion;

  beforeEach(function () {
    root = createTemporaryDirectory.run();
    readPackageVersion = new ReadPackageVersion(root, new FileSystem());
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("returns the version field", function () {
    writeFiles.run(root, { "app/backend/package.json": '{"name":"@x/backend","version":"0.3.2"}' });

    assert.strictEqual(readPackageVersion.run(backend), "0.3.2");
  });

  it("returns none when there is no version field", function () {
    writeFiles.run(root, { "app/backend/package.json": '{"name":"@x/backend"}' });

    assert.strictEqual(readPackageVersion.run(backend), undefined);
  });

  it("returns none when the version isn't a string", function () {
    writeFiles.run(root, { "app/backend/package.json": '{"name":"@x/backend","version":3}' });

    assert.strictEqual(readPackageVersion.run(backend), undefined);
  });
});
