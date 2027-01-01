import assert from "node:assert";
import { describe, it } from "node:test";
import NpmCacheKey from "../src/NpmCacheKey";
import CreateLockfile from "./CreateLockfile";

describe("NpmCacheKey", function () {
  const createLockfile = new CreateLockfile();
  const npmCacheKey = new NpmCacheKey("npm-deps-");

  it("starts with the prefix, followed by a sha256 in hex", function () {
    const lockfile = createLockfile.run();

    const key = npmCacheKey.run(lockfile);

    assert.match(key, /^npm-deps-[0-9a-f]{64}$/);
  });

  it("keeps the key when the root's version changes", function () {
    const before = createLockfile.run({ root: "0.1.0" });
    const after = createLockfile.run({ root: "0.2.0" });

    const keyBefore = npmCacheKey.run(before);
    const keyAfter = npmCacheKey.run(after);

    assert.strictEqual(keyAfter, keyBefore);
  });

  it("keeps the key when a workspace's version changes", function () {
    const before = createLockfile.run({ backend: "0.3.0" });
    const after = createLockfile.run({ backend: "0.3.1" });

    const keyBefore = npmCacheKey.run(before);
    const keyAfter = npmCacheKey.run(after);

    assert.strictEqual(keyAfter, keyBefore);
  });

  it("changes the key when a dependency's version changes", function () {
    const before = createLockfile.run({ dependency: "1.3.0" });
    const after = createLockfile.run({ dependency: "1.3.1" });

    const keyBefore = npmCacheKey.run(before);
    const keyAfter = npmCacheKey.run(after);

    assert.notStrictEqual(keyAfter, keyBefore);
  });

  it("changes the key when a dependency nested under a workspace changes", function () {
    const before = createLockfile.run({ nestedDependency: "1.0.1" });
    const after = createLockfile.run({ nestedDependency: "1.0.2" });

    const keyBefore = npmCacheKey.run(before);
    const keyAfter = npmCacheKey.run(after);

    assert.notStrictEqual(keyAfter, keyBefore);
  });

  it("ignores the lockfile's formatting", function () {
    const indented = createLockfile.run();
    const parsed: unknown = JSON.parse(indented);
    const compact = JSON.stringify(parsed);

    const keyIndented = npmCacheKey.run(indented);
    const keyCompact = npmCacheKey.run(compact);

    assert.strictEqual(keyCompact, keyIndented);
  });

  it("throws when the lockfile is not a JSON object", function () {
    assert.throws(function () {
      npmCacheKey.run("[]");
    }, /not a JSON object/);
  });
});
