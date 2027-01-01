import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import type ToolPolicyInterface from "../../src/agent/ToolPolicyInterface";
import SearchResultFilter from "../../src/workingcopy/SearchResultFilter";
import CreateTempDir from "../files/CreateTempDir";
import CreateRepoSnapshot from "../git/CreateRepoSnapshot";
import CreateWorkingCopy from "./CreateWorkingCopy";
import type { WorkingCopy } from "./CreateWorkingCopy";
import CreateWorkingCopyPolicy from "./CreateWorkingCopyPolicy";

describe("WorkingCopyToolPolicy", function () {
  const temp = new CreateTempDir();
  const untracked = "Only files git tracks can be read in the working copy; untracked and ignored files stay private.";

  afterEach(async function () {
    await temp.remove();
  });

  async function createPolicy(): Promise<{ policy: ToolPolicyInterface } & WorkingCopy> {
    const copy = await new CreateWorkingCopy().run(await temp.run());
    return { policy: new CreateWorkingCopyPolicy().run(copy.folder), ...copy };
  }

  describe("before a tool call", function () {
    it("allows reading a tracked file", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Read", { file_path: "src/a.ts" }), undefined);
    });

    it("denies reading an ignored file", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Read", { file_path: ".env" }), untracked);
    });

    it("denies reading an untracked file", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Read", { file_path: "notes.txt" }), untracked);
    });

    it("denies reading through a tracked link to an ignored file", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Read", { file_path: "link-env" }), untracked);
    });

    it("denies reading below .git", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Read", { file_path: ".git/config" }), "Files below .git can't be read.");
    });

    it("denies a Read without a path", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Read", {}), untracked);
    });

    it("keeps the workspace guard's rules", async function () {
      const { policy, outside } = await createPolicy();

      const reason = await policy.before("Read", { file_path: join(outside, "secret.txt") });

      assert.strictEqual(reason, "Only files inside the checkout can be read.");
    });

    it("denies tools other than the read-only ones", async function () {
      const { policy } = await createPolicy();

      assert.match(String(await policy.before("Bash", { command: "cat .env" })), /^Bash is not available/);
    });

    it("allows a search in the whole working copy", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Grep", { pattern: "SECRET" }), undefined);
    });

    it("allows a search in a folder with tracked files", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Glob", { pattern: "*", path: "src" }), undefined);
    });

    it("denies a search in an ignored folder", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Grep", { pattern: "SECRET", path: "build" }), untracked);
    });

    it("denies a search in the .git folder", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.before("Grep", { pattern: "url", path: ".git" }), "Files below .git can't be read.");
    });
  });

  describe("after a tool call", function () {
    it("keeps only tracked files in a Glob result", async function () {
      const { policy, folder } = await createPolicy();
      const output = { durationMs: 3, numFiles: 3, filenames: [join(folder, "src", "a.ts"), join(folder, ".env"), "notes.txt"], truncated: false };

      const result = await policy.after("Glob", { pattern: "**/*" }, output);

      assert.deepStrictEqual(result, { durationMs: 3, numFiles: 1, filenames: [join(folder, "src", "a.ts")], truncated: false });
    });

    it("drops totals from a Glob result, since they would count hidden files", async function () {
      const { policy } = await createPolicy();
      const output = { durationMs: 3, numFiles: 1, filenames: ["src/a.ts"], truncated: false, totalMatches: 5, countIsComplete: true };

      const result = await policy.after("Glob", { pattern: "**/*" }, output);

      assert.deepStrictEqual(result, { durationMs: 3, numFiles: 1, filenames: ["src/a.ts"], truncated: false });
    });

    it("keeps only tracked files in a Grep file list", async function () {
      const { policy } = await createPolicy();
      const output = { mode: "files_with_matches", numFiles: 2, filenames: ["src/a.ts", ".env"] };

      const result = await policy.after("Grep", { pattern: "a" }, output);

      assert.deepStrictEqual(result, { mode: "files_with_matches", numFiles: 1, filenames: ["src/a.ts"] });
    });

    it("keeps only lines of tracked files in Grep's text output", async function () {
      const { policy } = await createPolicy();
      const output = { mode: "content", numFiles: 0, filenames: [], content: "src/a.ts:1:export\n.env:1:TOKEN=SECRET", numLines: 2, numMatches: 2 };

      const result = await policy.after("Grep", { pattern: "e", output_mode: "content" }, output);

      assert.deepStrictEqual(result, { mode: "content", numFiles: 0, filenames: [], content: "src/a.ts:1:export", numLines: 1 });
    });

    it("passes a search in one tracked file unchanged, since its lines carry no path", async function () {
      const { policy } = await createPolicy();
      const output = { mode: "content", numFiles: 1, filenames: ["src/a.ts"], content: "1:export const a = 1;" };

      assert.strictEqual(await policy.after("Grep", { pattern: "a", path: "src/a.ts" }, output), undefined);
    });

    it("turns a Glob result of an unexpected shape into an empty one", async function () {
      const { policy } = await createPolicy();

      assert.deepStrictEqual(await policy.after("Glob", {}, ".env\nnotes.txt"), SearchResultFilter.EMPTY_GLOB);
    });

    it("turns a Grep result of an unexpected shape into an empty one", async function () {
      const { policy } = await createPolicy();

      assert.deepStrictEqual(await policy.after("Grep", {}, { filenames: "src/a.ts" }), SearchResultFilter.EMPTY_GREP);
    });

    it("passes a Read result unchanged, since only tracked files can be read", async function () {
      const { policy } = await createPolicy();

      assert.strictEqual(await policy.after("Read", { file_path: "src/a.ts" }, { type: "text" }), undefined);
    });
  });

  it("leaves the working copy unchanged", async function () {
    const { policy, folder } = await createPolicy();
    const snapshot = new CreateRepoSnapshot();
    const before = await snapshot.run(folder);

    await policy.before("Read", { file_path: "src/a.ts" });
    await policy.after("Grep", { pattern: "a" }, { filenames: ["src/a.ts", ".env"], content: ".env:1:x" });

    assert.strictEqual(await snapshot.run(folder), before);
  });
});
