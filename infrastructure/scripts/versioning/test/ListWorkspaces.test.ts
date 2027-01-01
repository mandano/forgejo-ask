import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FileSystem from "../src/FileSystem";
import ListWorkspaces from "../src/ListWorkspaces";
import type Workspace from "../src/Workspace";
import CreateMonorepo from "./CreateMonorepo";
import CreateRootPackageJson from "./CreateRootPackageJson";
import CreateTemporaryDirectory from "./CreateTemporaryDirectory";
import CreateWorkspaceFiles from "./CreateWorkspaceFiles";
import WriteFiles from "./WriteFiles";

describe("ListWorkspaces", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createRootPackageJson = new CreateRootPackageJson();
  const createWorkspaceFiles = new CreateWorkspaceFiles();
  const writeFiles = new WriteFiles();
  const fileSystem = new FileSystem();
  let root: string;

  beforeEach(function () {
    root = createTemporaryDirectory.run();
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("returns each listed workspace with the name from its package.json", function () {
    createRootPackageJson.run(root, ["app/shared", "app/client/userscript"]);
    createWorkspaceFiles.run(root, { directory: "app/shared", name: "@x/shared", dependencies: [], isLibrary: true }, {}, "0.0.0");
    createWorkspaceFiles.run(root, { directory: "app/client/userscript", name: "@x/userscript", dependencies: [], isLibrary: false });

    const result = new ListWorkspaces(root, fileSystem).run();

    assert.deepStrictEqual(result, [
      { directory: "app/shared", name: "@x/shared", dependencies: [], isLibrary: true },
      { directory: "app/client/userscript", name: "@x/userscript", dependencies: [], isLibrary: false },
    ]);
  });

  it("reads the names in dependencies and devDependencies", function () {
    createRootPackageJson.run(root, ["app/backend"]);
    const manifest = JSON.stringify({
      name: "@x/backend",
      dependencies: { "@x/shared": "*", openai: "^7.0.0" },
      devDependencies: { linkedom: "^0.18.0" },
    });
    writeFiles.run(root, { "app/backend/package.json": manifest });

    const result = new ListWorkspaces(root, fileSystem).run();

    assert.deepStrictEqual(result, [
      { directory: "app/backend", name: "@x/backend", dependencies: ["@x/shared", "openai", "linkedom"], isLibrary: false },
    ]);
  });

  it("takes a workspace others depend on for a deliverable when it has a version", function () {
    const userscript = CreateMonorepo.USERSCRIPT;
    const extension: Workspace = { ...CreateMonorepo.EXTENSION, dependencies: [userscript.name] };
    createRootPackageJson.run(root, [userscript.directory, extension.directory]);
    createWorkspaceFiles.run(root, userscript, {}, "0.4.2");
    createWorkspaceFiles.run(root, extension, {}, "0.0.0");

    const result = new ListWorkspaces(root, fileSystem).run();

    assert.deepStrictEqual(result, [userscript, extension]);
  });

  it("returns no workspaces when the root package.json lists none", function () {
    writeFiles.run(root, { "package.json": "{}" });

    const result = new ListWorkspaces(root, fileSystem).run();

    assert.deepStrictEqual(result, []);
  });

  it("throws when a workspace package.json has no name", function () {
    createRootPackageJson.run(root, ["app/client/userscript"]);
    writeFiles.run(root, { "app/client/userscript/package.json": "{}" });
    const listWorkspaces = new ListWorkspaces(root, fileSystem);

    assert.throws(function () {
      listWorkspaces.run();
    }, /app\/client\/userscript\/package\.json has no name/);
  });
});
