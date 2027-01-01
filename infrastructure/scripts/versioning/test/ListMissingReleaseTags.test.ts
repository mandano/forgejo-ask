import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import ListLibraries from "../src/ListLibraries";
import ListMissingReleaseTags from "../src/ListMissingReleaseTags";
import ReadPackageVersion from "../src/ReadPackageVersion";
import ReadReleaseTag from "../src/ReadReleaseTag";
import CreateMonorepo from "./CreateMonorepo";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";
import CreateWorkspaceFiles from "./CreateWorkspaceFiles";
import GitCommand from "./GitCommand";

describe("ListMissingReleaseTags", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createWorkspaceFiles = new CreateWorkspaceFiles();
  const workspaces = [CreateMonorepo.SHARED, CreateMonorepo.BACKEND, CreateMonorepo.USERSCRIPT];
  let readReleaseTag: ReadReleaseTag;

  beforeEach(function () {
    const root = createTemporaryDirectory.run();
    createWorkspaceFiles.run(root, CreateMonorepo.SHARED, {}, "0.0.0");
    createWorkspaceFiles.run(root, CreateMonorepo.BACKEND, {}, "1.0.1");
    createWorkspaceFiles.run(root, CreateMonorepo.USERSCRIPT, {}, "2.0.1");
    const readPackageVersion = new ReadPackageVersion(root, new FileSystem());
    readReleaseTag = new ReadReleaseTag(readPackageVersion, new ListLibraries(workspaces));
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("returns the release tags that don't exist", function () {
    const git = new GitCommand({ "tag --list": "@x/backend@1.0.0\n@x/backend@1.0.1\n@x/userscript@2.0.0\n" });

    const result = new ListMissingReleaseTags(workspaces, readReleaseTag, git).run();

    assert.deepStrictEqual(result, ["@x/userscript@2.0.1"]);
  });

  it("returns none when every release tag exists, without asking for a library's tag", function () {
    const git = new GitCommand({ "tag --list": "@x/backend@1.0.1\n@x/userscript@2.0.1\n" });

    const result = new ListMissingReleaseTags(workspaces, readReleaseTag, git).run();

    assert.deepStrictEqual(result, []);
  });
});
