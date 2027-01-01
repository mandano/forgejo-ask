import assert from "node:assert";
import { describe, it } from "node:test";
import ListChangedFiles from "../src/ListChangedFiles";
import ListUnreleasedFiles from "../src/ListUnreleasedFiles";
import NulSeparatedList from "../src/NulSeparatedList";
import GitCommand from "./GitCommand";

describe("ListUnreleasedFiles", function () {
  const diff = "diff --name-only --no-renames -z";
  const list = new NulSeparatedList();

  it("returns the plain diff for a single base", function () {
    const git = new GitCommand({ [`${diff} release after`]: "a.ts\0b.ts\0" });
    const listUnreleasedFiles = new ListUnreleasedFiles(new ListChangedFiles(git, list));

    const result = listUnreleasedFiles.run(["release"], "after");

    assert.deepStrictEqual(result, ["a.ts", "b.ts"]);
  });

  it("returns only the files that differ from every base", function () {
    const git = new GitCommand({
      [`${diff} release-a after`]: "a.ts\0shared.ts\0",
      [`${diff} release-b after`]: "b.ts\0shared.ts\0",
    });
    const listUnreleasedFiles = new ListUnreleasedFiles(new ListChangedFiles(git, list));

    const result = listUnreleasedFiles.run(["release-a", "release-b"], "after");

    assert.deepStrictEqual(result, ["shared.ts"]);
  });

  it("returns no files for no bases", function () {
    const listUnreleasedFiles = new ListUnreleasedFiles(new ListChangedFiles(new GitCommand({}), list));

    const result = listUnreleasedFiles.run([], "after");

    assert.deepStrictEqual(result, []);
  });
});
