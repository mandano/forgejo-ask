import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import FindOwningWorkspace from "../src/FindOwningWorkspace";
import IsVersionRelevantFile from "../src/IsVersionRelevantFile";
import ListChangedWorkspaces from "../src/ListChangedWorkspaces";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";
import CreateWorkspaceFiles from "./CreateWorkspaceFiles";
import CreateMonorepo from "./CreateMonorepo";

describe("ListChangedWorkspaces", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createWorkspaceFiles = new CreateWorkspaceFiles();
  let listChangedWorkspaces: ListChangedWorkspaces;

  beforeEach(function () {
    const root = createTemporaryDirectory.run();
    const workspaces = [CreateMonorepo.SHARED, CreateMonorepo.BACKEND];
    for (const workspace of workspaces) {
      createWorkspaceFiles.run(root, workspace);
    }

    const findOwningWorkspace = new FindOwningWorkspace(root, workspaces, new FileSystem());
    listChangedWorkspaces = new ListChangedWorkspaces(findOwningWorkspace, new IsVersionRelevantFile());
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("returns each workspace that owns a relevant file once", function () {
    const files = ["app/backend/src/a.ts", "app/backend/package.json", "app/shared/src/b.ts"];

    const result = listChangedWorkspaces.run(files);

    assert.deepStrictEqual(result, new Set(["@x/backend", "@x/shared"]));
  });

  it("leaves out a workspace whose changed files are all irrelevant", function () {
    const result = listChangedWorkspaces.run(["app/backend/test/a.test.ts", "app/backend/Readme.md"]);

    assert.deepStrictEqual(result, new Set());
  });

  it("leaves out files outside every workspace", function () {
    const result = listChangedWorkspaces.run([
      "infrastructure/containerfiles/backend/Containerfile",
      "infrastructure/scripts/versioning/src/a.ts",
    ]);

    assert.deepStrictEqual(result, new Set());
  });
});
