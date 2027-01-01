import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import type TrackedPathCheck from "../../src/workingcopy/TrackedPathCheck";
import CreateTempDir from "../files/CreateTempDir";
import CreateTrackedPathCheck from "./CreateTrackedPathCheck";
import CreateWorkingCopy from "./CreateWorkingCopy";
import type { WorkingCopy } from "./CreateWorkingCopy";

describe("TrackedPathCheck", function () {
  const temp = new CreateTempDir();

  afterEach(async function () {
    await temp.remove();
  });

  async function createCheck(): Promise<{ check: TrackedPathCheck } & WorkingCopy> {
    const copy = await new CreateWorkingCopy().run(await temp.run());
    return { check: new CreateTrackedPathCheck().run(copy.folder), ...copy };
  }

  it("accepts a tracked file by its relative path", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFile("src/a.ts"), true);
  });

  it("accepts a tracked file by its absolute path", async function () {
    const { check, folder } = await createCheck();

    assert.strictEqual(await check.isFile(join(folder, "src", "a.ts")), true);
  });

  it("refuses an ignored file", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFile(".env"), false);
  });

  it("refuses an untracked file", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFile("notes.txt"), false);
  });

  it("refuses a tracked link to a file outside the working copy", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFile("link-out"), false);
  });

  it("refuses a tracked link to an ignored file", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFile("link-env"), false);
  });

  it("refuses a file below .git", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFile(".git/config"), false);
  });

  it("refuses a file outside the working copy", async function () {
    const { check, outside } = await createCheck();

    assert.strictEqual(await check.isFile(join(outside, "secret.txt")), false);
  });

  it("refuses a missing file", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFile("src/gone.ts"), false);
  });

  it("accepts the top folder", async function () {
    const { check, folder } = await createCheck();

    assert.strictEqual(await check.isFolder(folder), true);
  });

  it("accepts a folder with tracked files", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFolder("src"), true);
  });

  it("refuses an ignored folder", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFolder("build"), false);
  });

  it("refuses the .git folder", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isFolder(".git"), false);
  });

  it("sees a path below .git without looking at the disk", async function () {
    const { check } = await createCheck();

    assert.strictEqual(check.isInGitFolder("src/../.git/HEAD"), true);
  });

  it("doesn't see a .git folder in an ordinary path", async function () {
    const { check } = await createCheck();

    assert.strictEqual(check.isInGitFolder("src/a.ts"), false);
  });

  it("knows a tracked name without resolving links", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isTrackedName("link-out"), true);
  });

  it("doesn't know an untracked name", async function () {
    const { check } = await createCheck();

    assert.strictEqual(await check.isTrackedName("notes.txt"), false);
  });
});
