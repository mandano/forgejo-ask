import assert from "node:assert";
import { mkdir, realpath, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import LocalRepoScanner from "../../src/local/LocalRepoScanner";
import CreateTempDir from "../files/CreateTempDir";
import CreateRepoFolders from "./CreateRepoFolders";

describe("LocalRepoScanner", function () {
  const temp = new CreateTempDir();
  const folders = new CreateRepoFolders();
  const files = new NodeFileSystem();

  afterEach(async function () {
    await temp.remove();
  });

  async function labels(roots: string[]): Promise<string[]> {
    const found = await new LocalRepoScanner(files, roots).scan();
    const names: string[] = [];
    for (const folder of found) {
      names.push(folder.label);
    }

    return names;
  }

  it("finds a repository one level below the root", async function () {
    const root = await temp.run();
    await folders.run(root, ["demo"]);

    assert.deepStrictEqual(await labels([root]), ["demo"]);
  });

  it("finds a repository two levels below the root", async function () {
    const root = await temp.run();
    await folders.run(root, ["projects/demo"]);

    assert.deepStrictEqual(await labels([root]), ["projects/demo"]);
  });

  it("doesn't look three levels deep", async function () {
    const root = await temp.run();
    await folders.run(root, ["a/b/demo"]);

    assert.deepStrictEqual(await labels([root]), []);
  });

  it("gives the real path", async function () {
    const root = await temp.run();
    await folders.run(root, ["demo"]);

    const [found] = await new LocalRepoScanner(files, [root]).scan();

    if (found === undefined) {
      assert.fail("the repository should be found");
    }
    assert.strictEqual(found.path, await realpath(join(root, "demo")));
  });

  it("finds a working copy whose .git is a file", async function () {
    const root = await temp.run();
    await mkdir(join(root, "worktree"));
    await writeFile(join(root, "worktree", ".git"), "gitdir: /elsewhere\n");

    assert.deepStrictEqual(await labels([root]), ["worktree"]);
  });

  it("skips hidden folders", async function () {
    const root = await temp.run();
    await folders.run(root, [".config/demo"]);

    assert.deepStrictEqual(await labels([root]), []);
  });

  it("skips node_modules", async function () {
    const root = await temp.run();
    await folders.run(root, ["node_modules/demo"]);

    assert.deepStrictEqual(await labels([root]), []);
  });

  it("doesn't look inside a repository", async function () {
    const root = await temp.run();
    await folders.run(root, ["demo", "demo/vendor"]);

    assert.deepStrictEqual(await labels([root]), ["demo"]);
  });

  it("ignores a link that leads out of the root", async function () {
    const root = await temp.run();
    const outside = await temp.run();
    await folders.run(outside, ["secret"]);
    await symlink(join(outside, "secret"), join(root, "link"));

    assert.deepStrictEqual(await labels([root]), []);
  });

  it("lists a repository reached through a link inside the root once", async function () {
    const root = await temp.run();
    await folders.run(root, ["demo"]);
    await symlink(join(root, "demo"), join(root, "link"));

    assert.deepStrictEqual(await labels([root]), ["demo"]);
  });

  it("searches every root", async function () {
    const first = await temp.run();
    const second = await temp.run();
    await folders.run(first, ["one"]);
    await folders.run(second, ["two"]);

    assert.deepStrictEqual(await labels([first, second]), ["one", "two"]);
  });

  it("skips a root that doesn't exist", async function () {
    const root = await temp.run();

    assert.deepStrictEqual(await labels([join(root, "missing")]), []);
  });

  it("finds nothing without roots", async function () {
    assert.deepStrictEqual(await labels([]), []);
  });
});
