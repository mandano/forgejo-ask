import assert from "node:assert";
import { describe, it } from "node:test";
import FindWorkspaceImports from "./FindWorkspaceImports";
import ReadDependencyNames from "./ReadDependencyNames";
import ReadManifestList from "./ReadManifestList";
import ReadManifestString from "./ReadManifestString";
import ReadRepositoryFile from "./ReadRepositoryFile";

// The automatic version bumps find the deliverables a library is bundled into
// through the workspaces' package.json. A workspace that imports another one without declaring it
// would miss the library's bumps, so every import has to show up there.
describe("Workspace dependencies", function () {
  const files = new ReadRepositoryFile();
  const readList = new ReadManifestList();
  const readString = new ReadManifestString();
  const readDependencies = new ReadDependencyNames();
  const manifestText = files.run("package.json");
  const manifest: unknown = JSON.parse(manifestText);

  it("every workspace declares the workspaces it imports", function () {
    const workspaces = readList.run(manifest, "workspaces");
    if (workspaces === undefined || workspaces.length === 0) {
      assert.fail("package.json should list its workspaces");
    }

    const packageNames: string[] = [];
    for (const workspace of workspaces) {
      const text = files.run(`${workspace}/package.json`);
      const name = readString.run(JSON.parse(text), ["name"]);
      if (name === undefined) {
        assert.fail(`${workspace}/package.json should have a name`);
      }

      packageNames.push(name);
    }

    const findImports = new FindWorkspaceImports(packageNames);
    const undeclared: string[] = [];
    for (const workspace of workspaces) {
      const workspaceText = files.run(`${workspace}/package.json`);
      const workspaceManifest: unknown = JSON.parse(workspaceText);
      const name = readString.run(workspaceManifest, ["name"]);
      const declared = readDependencies.run(workspaceManifest);
      const sources = files.listBelow(workspace, ".ts");
      for (const source of sources) {
        const text = files.run(source);
        const imported = findImports.run(text);
        for (const importedName of imported) {
          if (importedName !== name && !declared.has(importedName)) {
            undeclared.push(`${source} imports ${importedName}`);
          }
        }
      }
    }

    assert.deepStrictEqual(undeclared, []);
  });
});
