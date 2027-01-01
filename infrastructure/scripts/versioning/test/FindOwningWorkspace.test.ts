import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import FindOwningWorkspace from "../src/FindOwningWorkspace";
import type Workspace from "../src/Workspace";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";
import CreateWorkspaceFiles from "./CreateWorkspaceFiles";
import WriteFiles from "./WriteFiles";

describe("FindOwningWorkspace", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createWorkspaceFiles = new CreateWorkspaceFiles();
  const backend: Workspace = { directory: "app/backend", name: "@x/backend", dependencies: [], isLibrary: false };
  let findOwningWorkspace: FindOwningWorkspace;

  beforeEach(function () {
    const root = createTemporaryDirectory.run();
    createWorkspaceFiles.run(root, backend);
    createWorkspaceFiles.run(root, { directory: "app/backend/tool", name: "tool", dependencies: [], isLibrary: false });
    new WriteFiles().run(root, { "package.json": "{}" });
    findOwningWorkspace = new FindOwningWorkspace(root, [backend], new FileSystem());
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("returns the workspace for a file inside it", function () {
    const result = findOwningWorkspace.run("app/backend/src/http/AskServer.ts");

    assert.deepStrictEqual(result, backend);
  });

  it("returns the workspace for its own package.json", function () {
    const result = findOwningWorkspace.run("app/backend/package.json");

    assert.deepStrictEqual(result, backend);
  });

  it("returns the workspace for a file that no longer exists", function () {
    const result = findOwningWorkspace.run("app/backend/src/deleted/Gone.ts");

    assert.deepStrictEqual(result, backend);
  });

  it("returns none for a file in a nested package that is not a workspace", function () {
    const result = findOwningWorkspace.run("app/backend/tool/src/index.ts");

    assert.strictEqual(result, undefined);
  });

  it("returns none for a file in the folder that holds the workspaces", function () {
    const result = findOwningWorkspace.run("app/Readme.md");

    assert.strictEqual(result, undefined);
  });

  it("returns none for a file at the repository root", function () {
    const result = findOwningWorkspace.run("package-lock.json");

    assert.strictEqual(result, undefined);
  });

  it("returns none for a file outside every package", function () {
    const result = findOwningWorkspace.run(".forgejo/workflows/run-unit-tests.yaml");

    assert.strictEqual(result, undefined);
  });
});
