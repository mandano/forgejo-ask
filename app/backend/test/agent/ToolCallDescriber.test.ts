import assert from "node:assert";
import { symlink } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import ToolCallDescriber from "../../src/agent/ToolCallDescriber";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import CreateTempDir from "../files/CreateTempDir";

describe("ToolCallDescriber", function () {
  const temp = new CreateTempDir();
  const describer = new ToolCallDescriber(new NodeFileSystem(), new ToolCallGuard());

  afterEach(async function () {
    await temp.remove();
  });

  it("names a file relative to the root", async function () {
    const call = await describer.describe("Read", { file_path: "/w/src/a.ts" }, "/w");

    assert.deepStrictEqual(call, { name: "Read", target: "src/a.ts" });
  });

  it("names a file relative to the root when the agent uses the root's real path", async function () {
    const folder = await temp.run();
    const real = await temp.run();
    const link = join(folder, "link");
    await symlink(real, link);

    const call = await describer.describe("Read", { file_path: join(real, "a.ts") }, link);

    assert.deepStrictEqual(call, { name: "Read", target: "a.ts" });
  });

  it("keeps an absolute path outside the root as the agent wrote it", async function () {
    const call = await describer.describe("Read", { file_path: "/etc/passwd" }, "/w");

    assert.deepStrictEqual(call, { name: "Read", target: "/etc/passwd" });
  });

  it("keeps a relative path outside the root as the agent wrote it", async function () {
    const call = await describer.describe("Read", { file_path: "../.env" }, "/w");

    assert.deepStrictEqual(call, { name: "Read", target: "../.env" });
  });

  it("treats a folder whose name starts with the root's as outside", async function () {
    const call = await describer.describe("Read", { file_path: "/work/a.ts" }, "/w");

    assert.deepStrictEqual(call, { name: "Read", target: "/work/a.ts" });
  });

  it("names the pattern and the folder of a search", async function () {
    const call = await describer.describe("Grep", { pattern: "Greeter", path: "/w/src" }, "/w");

    assert.deepStrictEqual(call, { name: "Grep", target: "Greeter", within: "src" });
  });

  it("names no folder for a search without one", async function () {
    const call = await describer.describe("Glob", { pattern: "**/*.ts" }, "/w");

    assert.deepStrictEqual(call, { name: "Glob", target: "**/*.ts" });
  });

  it("names the root itself with a dot", async function () {
    const call = await describer.describe("Glob", { pattern: "*", path: "/w" }, "/w");

    assert.deepStrictEqual(call, { name: "Glob", target: "*", within: "." });
  });

  it("leaves the target empty for a malformed input", async function () {
    const call = await describer.describe("Read", { file_path: 5 }, "/w");

    assert.deepStrictEqual(call, { name: "Read", target: "" });
  });

  it("describes no tool the agent doesn't have", async function () {
    const call = await describer.describe("Bash", { command: "ls" }, "/w");

    assert.strictEqual(call, undefined);
  });
});
