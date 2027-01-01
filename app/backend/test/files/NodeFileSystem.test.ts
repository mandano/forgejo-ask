import assert from "node:assert";
import { stat, symlink } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import CreateTempDir from "./CreateTempDir";

describe("NodeFileSystem", function () {
  const files = new NodeFileSystem();
  const temp = new CreateTempDir();

  afterEach(async function () {
    await temp.remove();
  });

  it("writes a file with missing parent folders and reads it back", async function () {
    const root = await temp.run();
    const path = join(root, "a", "b", "c.json");

    await files.writeText(path, "{}");

    assert.strictEqual(await files.readText(path), "{}");
  });

  it("writes files readable by the owner only", async function () {
    const root = await temp.run();
    const path = join(root, "secret.json");

    await files.writeText(path, "{}");

    const info = await stat(path);
    assert.strictEqual(info.mode & 0o777, 0o600);
  });

  it("reads a missing file as undefined", async function () {
    const root = await temp.run();

    assert.strictEqual(await files.readText(join(root, "missing")), undefined);
  });

  it("lists a missing folder as empty", async function () {
    const root = await temp.run();

    assert.deepStrictEqual(await files.list(join(root, "missing")), []);
  });

  it("removes a folder tree", async function () {
    const root = await temp.run();
    await files.writeText(join(root, "tree", "file"), "x");

    await files.remove(join(root, "tree"));

    assert.strictEqual(await files.exists(join(root, "tree")), false);
  });

  it("resolves links in a real path", async function () {
    const root = await temp.run();
    await files.writeText(join(root, "target"), "x");
    await symlink(join(root, "target"), join(root, "link"));

    const resolved = await files.realPath(join(root, "link"));

    assert.strictEqual(resolved, await files.realPath(join(root, "target")));
  });

  it("has no real path for a missing file", async function () {
    const root = await temp.run();

    assert.strictEqual(await files.realPath(join(root, "missing")), undefined);
  });
});
