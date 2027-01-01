import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import ListLibraries from "../src/ListLibraries";
import ReadPackageVersion from "../src/ReadPackageVersion";
import ReadReleaseTag from "../src/ReadReleaseTag";
import type Workspace from "../src/Workspace";
import CreateMonorepo from "./CreateMonorepo";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";
import CreateWorkspaceFiles from "./CreateWorkspaceFiles";
import WriteFiles from "./WriteFiles";

describe("ReadReleaseTag", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createWorkspaceFiles = new CreateWorkspaceFiles();
  const workspaces = [CreateMonorepo.SHARED, CreateMonorepo.BACKEND];
  let root: string;
  let readReleaseTag: ReadReleaseTag;

  beforeEach(function () {
    root = createTemporaryDirectory.run();
    const readPackageVersion = new ReadPackageVersion(root, new FileSystem());
    readReleaseTag = new ReadReleaseTag(readPackageVersion, new ListLibraries(workspaces));
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("returns name@version of a private deliverable", function () {
    createWorkspaceFiles.run(root, CreateMonorepo.BACKEND, {}, "0.3.2");

    assert.strictEqual(readReleaseTag.run(CreateMonorepo.BACKEND), "@x/backend@0.3.2");
  });

  it("returns none for a library", function () {
    createWorkspaceFiles.run(root, CreateMonorepo.SHARED, {}, "0.0.0");

    assert.strictEqual(readReleaseTag.run(CreateMonorepo.SHARED), undefined);
  });

  it("returns none for a deliverable without a version", function () {
    const userscript: Workspace = { directory: "app/client/userscript", name: "@x/userscript", dependencies: [], isLibrary: false };
    new WriteFiles().run(root, { "app/client/userscript/package.json": '{"name":"@x/userscript"}' });

    assert.strictEqual(readReleaseTag.run(userscript), undefined);
  });
});
