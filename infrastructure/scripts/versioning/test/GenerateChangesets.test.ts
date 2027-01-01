import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import GenerateChangesetsFactory from "../src/GenerateChangesetsFactory";
import GitCommand from "../src/GitCommand";
import CreateCommit from "./CreateCommit";
import CreateMonorepo from "./CreateMonorepo";

describe("GenerateChangesets", function () {
  const releaseMessage = "chore(release): bump package versions [skip ci]";
  const createMonorepo = new CreateMonorepo();
  const createCommit = new CreateCommit();
  const factory = new GenerateChangesetsFactory();
  let repository: string;
  let initial: string;

  beforeEach(function () {
    repository = createMonorepo.run();
    initial = createCommit.run(repository, "chore: baseline", {});
  });

  afterEach(function () {
    createMonorepo.remove();
  });

  it("bumps a deliverable whose src/ changed", function () {
    const after = createCommit.run(repository, "feat(backend): change", { "app/backend/src/main.ts": "1;\n" });

    const file = factory.create(repository).run(initial, after, "abc1234");

    if (file === undefined) {
      assert.fail("a changeset should be written");
    }

    assert.strictEqual(fs.readFileSync(file, "utf8"), '---\n"@x/backend": patch\n---\n\n');
  });

  it("bumps a deliverable whose build.ts changed, and the one that bundles its code", function () {
    const after = createCommit.run(repository, "build(userscript): change", { "app/client/userscript/build.ts": "1;\n" });

    const file = factory.create(repository).run(initial, after, "abc1234");

    if (file === undefined) {
      assert.fail("a changeset should be written");
    }

    assert.strictEqual(fs.readFileSync(file, "utf8"), '---\n"@x/chrome": patch\n"@x/userscript": patch\n---\n\n');
  });

  it("bumps every deliverable that bundles a changed library, but not the library", function () {
    const after = createCommit.run(repository, "feat(shared): change", { "app/shared/src/Protocol.ts": "1;\n" });

    const file = factory.create(repository).run(initial, after, "abc1234");

    if (file === undefined) {
      assert.fail("a changeset should be written");
    }

    const expected = '---\n"@x/backend": patch\n"@x/chrome": patch\n"@x/userscript": patch\n---\n\n';
    assert.strictEqual(fs.readFileSync(file, "utf8"), expected);
  });

  it("writes no changeset when only tests and docs changed", function () {
    const after = createCommit.run(repository, "test: change", {
      "app/backend/test/main.test.ts": "\n",
      "app/backend/Readme.md": "\n",
    });

    const result = factory.create(repository).run(initial, after, "abc1234");

    assert.strictEqual(result, undefined);
  });

  it("writes no changeset when only files outside every workspace changed", function () {
    const after = createCommit.run(repository, "ci: change", {
      ".forgejo/workflows/a.yaml": "\n",
      "infrastructure/containerfiles/backend/Containerfile": "\n",
      "package-lock.json": "{}\n",
      "infrastructure/scripts/versioning/src/a.ts": "\n",
    });

    const result = factory.create(repository).run(initial, after, "abc1234");

    assert.strictEqual(result, undefined);
  });

  it("only counts changes since the last release commit", function () {
    createCommit.run(repository, "feat(userscript): change", { "app/client/userscript/src/main.ts": "1;\n" });
    createCommit.run(repository, releaseMessage, {});
    const after = createCommit.run(repository, "feat(backend): change", { "app/backend/src/main.ts": "1;\n" });

    const file = factory.create(repository).run(initial, after, "abc1234");

    if (file === undefined) {
      assert.fail("a changeset should be written");
    }

    assert.strictEqual(fs.readFileSync(file, "utf8"), '---\n"@x/backend": patch\n---\n\n');
  });

  it("doesn't bump again what a release merged in through the second parent already bumped", function () {
    const git = new GitCommand(repository);
    createCommit.run(repository, releaseMessage, {});
    git.run(["checkout", "--quiet", "-b", "upstream"]);
    createCommit.run(repository, "feat(userscript): change", { "app/client/userscript/src/main.ts": "1;\n" });
    createCommit.run(repository, releaseMessage, {});
    git.run(["checkout", "--quiet", "main"]);
    createCommit.run(repository, "feat(backend): change", { "app/backend/src/main.ts": "1;\n" });
    git.run(["merge", "--quiet", "--no-ff", "--no-edit", "upstream"]);
    const after = git.run(["rev-parse", "HEAD"]).trim();

    const file = factory.create(repository).run(initial, after, "abc1234");

    if (file === undefined) {
      assert.fail("a changeset should be written");
    }

    assert.strictEqual(fs.readFileSync(file, "utf8"), '---\n"@x/backend": patch\n---\n\n');
  });

  it("writes the changeset into .changeset/ named after the id", function () {
    const after = createCommit.run(repository, "feat(backend): change", { "app/backend/src/main.ts": "1;\n" });

    const result = factory.create(repository).run(initial, after, "abc1234");

    assert.strictEqual(result, path.join(repository, ".changeset", "auto-abc1234.md"));
  });
});
