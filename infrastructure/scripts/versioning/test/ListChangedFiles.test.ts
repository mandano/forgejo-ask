import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import GitCommand from "../src/GitCommand";
import ListChangedFiles from "../src/ListChangedFiles";
import NulSeparatedList from "../src/NulSeparatedList";
import CreateCommit from "./CreateCommit";
import CreateGitRepository from "./CreateGitRepository";

describe("ListChangedFiles", function () {
  const createGitRepository = new CreateGitRepository();
  const createCommit = new CreateCommit();
  let repository: string;
  let listChangedFiles: ListChangedFiles;

  beforeEach(function () {
    repository = createGitRepository.run();
    const git = new GitCommand(repository);
    listChangedFiles = new ListChangedFiles(git, new NulSeparatedList());
  });

  afterEach(function () {
    createGitRepository.remove();
  });

  it("lists added, modified and deleted files between two commits", function () {
    const base = createCommit.run(repository, "feat: first", { "kept.txt": "1", "deleted.txt": "1" });
    const after = createCommit.run(repository, "feat: second", {
      "kept.txt": "2",
      "deleted.txt": undefined,
      "app/backend/src/added.ts": "1",
    });

    const result = listChangedFiles.run(base, after);

    assert.deepStrictEqual(result.sort(), ["app/backend/src/added.ts", "deleted.txt", "kept.txt"]);
  });

  it("lists both paths of a renamed file", function () {
    const content = "a file long enough for git to detect the rename\n".repeat(5);
    const base = createCommit.run(repository, "feat: first", { "app/backend/src/Old.ts": content });
    const after = createCommit.run(repository, "refactor: rename", {
      "app/backend/src/Old.ts": undefined,
      "app/client/userscript/src/New.ts": content,
    });

    const result = listChangedFiles.run(base, after);

    assert.deepStrictEqual(result.sort(), ["app/backend/src/Old.ts", "app/client/userscript/src/New.ts"]);
  });

  it("lists a file name with a space whole", function () {
    const base = createCommit.run(repository, "feat: first", { "a.txt": "1" });
    const after = createCommit.run(repository, "feat: second", { "dir/b c.txt": "1" });

    const result = listChangedFiles.run(base, after);

    assert.deepStrictEqual(result, ["dir/b c.txt"]);
  });

  it("lists nothing when base and after are the same commit", function () {
    const head = createCommit.run(repository, "feat: first", { "a.txt": "1" });

    const result = listChangedFiles.run(head, head);

    assert.deepStrictEqual(result, []);
  });
});
