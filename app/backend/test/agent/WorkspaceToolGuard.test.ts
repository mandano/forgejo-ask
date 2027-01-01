import assert from "node:assert";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import WorkspaceToolGuard from "../../src/agent/WorkspaceToolGuard";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import CreateTempDir from "../files/CreateTempDir";

describe("WorkspaceToolGuard", function () {
  const temp = new CreateTempDir();
  const guard = new WorkspaceToolGuard(new NodeFileSystem());

  afterEach(async function () {
    await temp.remove();
  });

  async function createRoot(): Promise<{ root: string; outside: string }> {
    const base = await temp.run();
    const root = join(base, "worktree");
    const outside = join(base, "secret.txt");
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "src", "a.ts"), "a");
    await writeFile(outside, "secret");
    return { root, outside };
  }

  it("allows reading a file in the worktree", async function () {
    const { root } = await createRoot();

    assert.strictEqual(await guard.check("Read", { file_path: join(root, "src", "a.ts") }, root), undefined);
  });

  it("allows a relative path in the worktree", async function () {
    const { root } = await createRoot();

    assert.strictEqual(await guard.check("Grep", { pattern: "x", path: "src" }, root), undefined);
  });

  it("allows a Grep without path", async function () {
    const { root } = await createRoot();

    assert.strictEqual(await guard.check("Grep", { pattern: "x" }, root), undefined);
  });

  it("denies reading a file outside the worktree", async function () {
    const { root, outside } = await createRoot();

    assert.match(await guard.check("Read", { file_path: outside }, root) ?? "", /inside the checkout/);
  });

  it("denies a parent path", async function () {
    const { root } = await createRoot();

    assert.notStrictEqual(await guard.check("Grep", { pattern: "x", path: ".." }, root), undefined);
  });

  it("denies a symlink that points outside the worktree", async function () {
    const { root, outside } = await createRoot();
    await symlink(outside, join(root, "link.txt"));

    assert.notStrictEqual(await guard.check("Read", { file_path: join(root, "link.txt") }, root), undefined);
  });

  it("denies a Glob pattern that climbs out of the worktree", async function () {
    const { root } = await createRoot();

    assert.match(await guard.check("Glob", { pattern: "../**/*.txt" }, root) ?? "", /Glob patterns/);
  });

  it("denies an absolute Glob pattern", async function () {
    const { root } = await createRoot();

    assert.notStrictEqual(await guard.check("Glob", { pattern: "/etc/*" }, root), undefined);
  });

  it("allows a Glob pattern inside the worktree", async function () {
    const { root } = await createRoot();

    assert.strictEqual(await guard.check("Glob", { pattern: "src/**/*.ts" }, root), undefined);
  });

  it("denies tools other than Read, Grep and Glob", async function () {
    const { root } = await createRoot();

    assert.match(await guard.check("Bash", { command: "ls" }, root) ?? "", /Bash is not available/);
  });

  it("denies everything when the worktree is missing", async function () {
    const { root } = await createRoot();

    assert.notStrictEqual(await guard.check("Read", { file_path: "a" }, join(root, "gone")), undefined);
  });
});
