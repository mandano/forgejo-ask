import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import GitCommand from "../src/GitCommand";
import ListUncommittedFiles from "../src/ListUncommittedFiles";
import NulSeparatedList from "../src/NulSeparatedList";
import CreateCommit from "./CreateCommit";
import CreateGitRepository from "./CreateGitRepository";
import WriteFiles from "./WriteFiles";

describe("ListUncommittedFiles", function () {
  const createGitRepository = new CreateGitRepository();
  const createCommit = new CreateCommit();
  const writeFiles = new WriteFiles();
  let repository: string;
  let git: GitCommand;
  let listUncommittedFiles: ListUncommittedFiles;

  beforeEach(function () {
    repository = createGitRepository.run();
    git = new GitCommand(repository);
    listUncommittedFiles = new ListUncommittedFiles(git, new NulSeparatedList());
    createCommit.run(repository, "feat: first", { "a.txt": "1", "b.txt": "1", ".gitignore": "ignored.txt\n" });
  });

  afterEach(function () {
    createGitRepository.remove();
  });

  it("lists nothing for a clean checkout", function () {
    assert.deepStrictEqual(listUncommittedFiles.run(), []);
  });

  it("lists an unstaged change", function () {
    writeFiles.run(repository, { "a.txt": "2" });

    assert.deepStrictEqual(listUncommittedFiles.run(), ["a.txt"]);
  });

  it("lists a staged change", function () {
    writeFiles.run(repository, { "a.txt": "2" });
    git.run(["add", "a.txt"]);

    assert.deepStrictEqual(listUncommittedFiles.run(), ["a.txt"]);
  });

  it("lists a deleted file", function () {
    writeFiles.run(repository, { "b.txt": undefined });

    assert.deepStrictEqual(listUncommittedFiles.run(), ["b.txt"]);
  });

  it("lists an untracked file", function () {
    writeFiles.run(repository, { "src/new.ts": "1" });

    assert.deepStrictEqual(listUncommittedFiles.run(), ["src/new.ts"]);
  });

  it("leaves out an ignored file", function () {
    writeFiles.run(repository, { "ignored.txt": "1" });

    assert.deepStrictEqual(listUncommittedFiles.run(), []);
  });
});
