import assert from "node:assert";
import { describe, it } from "node:test";
import DataPaths from "../../src/files/DataPaths";

describe("DataPaths", function () {
  const paths = new DataPaths("/data");

  it("names a bare clone by a hash of the repository", function () {
    assert.match(paths.repoDir("spike/demo"), /^\/data\/repos\/[0-9a-f]{32}\.git$/);
  });

  it("gives another repository another bare clone", function () {
    assert.notStrictEqual(paths.repoDir("spike/demo"), paths.repoDir("spike/other"));
  });

  it("keeps a bare clone's record next to it", function () {
    const record = paths.repoRecordFile("spike/demo");
    const bare = paths.repoDir("spike/demo");

    assert.strictEqual(record.replace(/\.json$/, ".git"), bare);
  });

  it("puts the bare clones in one folder", function () {
    assert.strictEqual(paths.reposDir(), "/data/repos");
  });

  it("names a worktree by a hash of repository and commit", function () {
    assert.match(paths.worktreeDir("spike/demo", "abc"), /^\/data\/worktrees\/[0-9a-f]{32}$/);
  });

  it("gives another commit another worktree", function () {
    assert.notStrictEqual(paths.worktreeDir("spike/demo", "abc"), paths.worktreeDir("spike/demo", "abd"));
  });

  it("keeps one file per session", function () {
    assert.strictEqual(paths.sessionFile("s1"), "/data/sessions/s1.json");
  });

  it("keeps one Claude Code config folder per session", function () {
    assert.strictEqual(paths.agentConfigDir("s1"), "/data/claude/s1");
  });
});
