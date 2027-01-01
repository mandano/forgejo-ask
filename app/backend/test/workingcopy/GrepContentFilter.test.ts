import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import GrepContentFilter from "../../src/workingcopy/GrepContentFilter";
import CreateTempDir from "../files/CreateTempDir";
import CreateTrackedPathCheck from "./CreateTrackedPathCheck";
import CreateWorkingCopy from "./CreateWorkingCopy";

describe("GrepContentFilter", function () {
  const temp = new CreateTempDir();

  afterEach(async function () {
    await temp.remove();
  });

  async function createFilter(): Promise<{ filter: GrepContentFilter; folder: string }> {
    const { folder } = await new CreateWorkingCopy().run(await temp.run());
    const check = new CreateTrackedPathCheck().run(folder);
    return { filter: new GrepContentFilter(check, new NodeFileSystem(), folder), folder };
  }

  async function filter(content: string): Promise<string[]> {
    const created = await createFilter();
    const kept = await created.filter.filter(content);
    return kept;
  }

  it("keeps a match in a tracked file", async function () {
    assert.deepStrictEqual(await filter("src/a.ts:2:export const b = a + 1;"), ["src/a.ts:2:export const b = a + 1;"]);
  });

  it("keeps a context line of a tracked file", async function () {
    assert.deepStrictEqual(await filter("src/a.ts-1-export const a = 1;"), ["src/a.ts-1-export const a = 1;"]);
  });

  it("keeps a match given with an absolute path", async function () {
    const created = await createFilter();
    const line = `${join(created.folder, "src", "a.ts")}:1:export`;

    assert.deepStrictEqual(await created.filter.filter(line), [line]);
  });

  it("keeps a tracked file whose name has a dash", async function () {
    assert.deepStrictEqual(await filter("my-file.ts:1:export const c = 3;"), ["my-file.ts:1:export const c = 3;"]);
  });

  it("keeps a tracked file in a list of files", async function () {
    assert.deepStrictEqual(await filter("src/a.ts"), ["src/a.ts"]);
  });

  it("keeps a count of a tracked file", async function () {
    assert.deepStrictEqual(await filter("src/a.ts:2"), ["src/a.ts:2"]);
  });

  it("keeps the separator between groups", async function () {
    assert.deepStrictEqual(await filter("--"), ["--"]);
  });

  it("drops a match in an ignored file", async function () {
    assert.deepStrictEqual(await filter(".env:1:TOKEN=SECRET"), []);
  });

  it("drops a match in an untracked file", async function () {
    assert.deepStrictEqual(await filter("notes.txt:1:SECRET notes"), []);
  });

  it("drops a match in an untracked file whose name starts like a context line of a tracked one", async function () {
    assert.deepStrictEqual(await filter("src/a.ts-1-x:1:SECRET tricky"), []);
  });

  it("drops a match read through a tracked link to a file outside", async function () {
    assert.deepStrictEqual(await filter("link-out:1:SECRET outside"), []);
  });

  it("drops a line that starts with no known file", async function () {
    assert.deepStrictEqual(await filter("1:SECRET"), []);
  });

  it("drops empty lines", async function () {
    assert.deepStrictEqual(await filter("src/a.ts:1:x\n\nsrc/a.ts:2:y"), ["src/a.ts:1:x", "src/a.ts:2:y"]);
  });

  it("filters each line on its own", async function () {
    const content = ["src/a.ts:1:export", ".env:1:TOKEN=SECRET", "--", "my-file.ts-1-export"].join("\n");

    assert.deepStrictEqual(await filter(content), ["src/a.ts:1:export", "--", "my-file.ts-1-export"]);
  });

  it("drops a match in a file below .git", async function () {
    const line = `${join(".git", "config")}:1:[core]`;

    assert.deepStrictEqual(await filter(line), []);
  });
});
