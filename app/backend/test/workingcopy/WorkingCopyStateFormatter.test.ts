import assert from "node:assert";
import { describe, it } from "node:test";
import WorkingCopyStateFormatter from "../../src/workingcopy/WorkingCopyStateFormatter";
import CreateWorkingCopyState from "./CreateWorkingCopyState";

describe("WorkingCopyStateFormatter", function () {
  const formatter = new WorkingCopyStateFormatter();
  const createState = new CreateWorkingCopyState();
  const head = CreateWorkingCopyState.HEAD;
  const targetCommit = CreateWorkingCopyState.TARGET_COMMIT;

  it("wraps the description in a working_copy tag", function () {
    assert.match(formatter.format(createState.run()), /^<working_copy>\n[\s\S]*\n<\/working_copy>$/);
  });

  it("names the branch and the commit", function () {
    assert.match(formatter.format(createState.run()), new RegExp(`on branch feature/greeting, at commit ${head}\\.`));
  });

  it("names a detached HEAD", function () {
    assert.match(formatter.format(createState.run({ branch: undefined })), /on a detached HEAD, at commit/);
  });

  it("names a repository without commits", function () {
    assert.match(formatter.format(createState.run({ head: undefined })), /at no commit yet\./);
  });

  it("says when the working copy is at the PR head", function () {
    assert.match(formatter.format(createState.run({ targetCommit: head })), new RegExp(`That is the PR head commit \\(${head}\\)\\.`));
  });

  it("warns when the working copy is on another commit than the PR head", function () {
    assert.match(formatter.format(createState.run()), new RegExp(`The PR head commit is ${targetCommit}, so the files may differ from the pull request's diff\\.`));
  });

  it("warns when the PR head is unknown", function () {
    assert.match(formatter.format(createState.run({ targetCommit: undefined })), /could not be looked up/);
  });

  it("says when the working copy is at the commit asked about", function () {
    const text = formatter.format(createState.run({ targetKind: "commit", targetCommit: head }));

    assert.match(text, new RegExp(`That is the commit asked about \\(${head}\\)\\.`));
  });

  it("warns when the working copy is on another commit than the file view's", function () {
    const text = formatter.format(createState.run({ targetKind: "file" }));

    assert.match(text, new RegExp(`The commit the file is shown at is ${targetCommit}, so the files may differ from the file as shown\\.`));
  });

  it("names the commit in the list of uncommitted changes", function () {
    const text = formatter.format(createState.run({ targetKind: "commit", changedFiles: ["a.ts"] }));

    assert.match(text, /uncommitted changes that the commit doesn't contain: a\.ts\./);
  });

  it("says when nothing is uncommitted", function () {
    assert.match(formatter.format(createState.run()), /No tracked file has uncommitted changes\./);
  });

  it("lists the files with uncommitted changes", function () {
    const text = formatter.format(createState.run({ changedFiles: ["src/a.ts", "b.ts"] }));

    assert.match(text, /uncommitted changes that the pull request doesn't contain: src\/a\.ts, b\.ts\./);
  });

  it("says when more files are changed than listed", function () {
    const text = formatter.format(createState.run({ changedFiles: ["a.ts"], moreChanged: true }));

    assert.match(text, /: a\.ts, and more\./);
  });
});
