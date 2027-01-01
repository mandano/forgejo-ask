import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import type DescribeVersion from "../src/DescribeVersion";
import DescribeVersionFactory from "../src/DescribeVersionFactory";
import FileSystem from "../src/FileSystem";
import GitCommand from "../src/GitCommand";
import ListWorkspaces from "../src/ListWorkspaces";
import CreateCommit from "./CreateCommit";
import CreateMonorepo from "./CreateMonorepo";
import WriteFiles from "./WriteFiles";

describe("DescribeVersion", function () {
  const createMonorepo = new CreateMonorepo();
  const createCommit = new CreateCommit();
  const writeFiles = new WriteFiles();
  const userscript = CreateMonorepo.USERSCRIPT;
  let repository: string;
  let git: GitCommand;
  let describeVersion: DescribeVersion;

  beforeEach(function () {
    repository = createMonorepo.run();
    git = new GitCommand(repository);
    const fileSystem = new FileSystem();
    const listWorkspaces = new ListWorkspaces(repository, fileSystem);
    const workspaces = listWorkspaces.run();
    const factory = new DescribeVersionFactory();
    describeVersion = factory.create(repository, workspaces);
  });

  afterEach(function () {
    createMonorepo.remove();
  });

  it("gives the package version on the commit that carries its tag", function () {
    git.run(["tag", "@x/userscript@0.1.0"]);

    assert.deepStrictEqual(describeVersion.run(userscript), { version: "0.1.0", label: "0.1.0" });
  });

  it("adds the number of commits since the tag", function () {
    git.run(["tag", "@x/userscript@0.1.0"]);
    createCommit.run(repository, "fix: one", { "app/client/userscript/src/main.ts": "2" });
    createCommit.run(repository, "docs: two", { "Readme.md": "1" });

    assert.deepStrictEqual(describeVersion.run(userscript), { version: "0.1.0.2", label: "0.1.0.2" });
  });

  it("counts from the tag of the version in package.json, not from a newer tag", function () {
    git.run(["tag", "@x/userscript@0.1.0"]);
    createCommit.run(repository, "fix: one", { "app/client/userscript/src/main.ts": "2" });
    git.run(["tag", "@x/userscript@0.9.0"]);

    assert.deepStrictEqual(describeVersion.run(userscript), { version: "0.1.0.1", label: "0.1.0.1" });
  });

  it("counts every commit when the version has no tag yet", function () {
    createCommit.run(repository, "fix: one", { "app/client/userscript/src/main.ts": "2" });

    assert.deepStrictEqual(describeVersion.run(userscript), { version: "0.1.0.2", label: "0.1.0.2" });
  });

  it("marks the label dirty for an uncommitted change in the deliverable", function () {
    git.run(["tag", "@x/userscript@0.1.0"]);
    writeFiles.run(repository, { "app/client/userscript/src/main.ts": "3" });

    assert.deepStrictEqual(describeVersion.run(userscript), { version: "0.1.0", label: "0.1.0+dirty" });
  });

  it("marks the label dirty for an untracked file in a library it depends on", function () {
    git.run(["tag", "@x/userscript@0.1.0"]);
    writeFiles.run(repository, { "app/shared/src/New.ts": "1" });

    assert.deepStrictEqual(describeVersion.run(userscript), { version: "0.1.0", label: "0.1.0+dirty" });
  });

  it("keeps the label clean for uncommitted changes that aren't relevant to it", function () {
    git.run(["tag", "@x/userscript@0.1.0"]);
    writeFiles.run(repository, { "app/backend/src/main.ts": "1", "app/client/userscript/src/Notes.md": "1", "Readme.md": "1" });

    assert.deepStrictEqual(describeVersion.run(userscript), { version: "0.1.0", label: "0.1.0" });
  });

  it("throws for a library", function () {
    assert.throws(function () {
      describeVersion.run(CreateMonorepo.SHARED);
    }, /@x\/shared is a library/);
  });

  it("throws for a version that isn't x.y.z", function () {
    writeFiles.run(repository, { "app/client/userscript/package.json": '{"name":"@x/userscript","version":"1.0.0-beta.1"}' });

    assert.throws(function () {
      describeVersion.run(userscript);
    }, /app\/client\/userscript\/package\.json has no x\.y\.z version/);
  });
});
