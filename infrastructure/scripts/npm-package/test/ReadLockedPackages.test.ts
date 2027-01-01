import assert from "node:assert";
import { describe, it } from "node:test";
import ReadLockedPackages from "../src/ReadLockedPackages";

describe("ReadLockedPackages", function () {
  const readLockedPackages = new ReadLockedPackages();

  it("returns the packages by folder", function () {
    const packages = readLockedPackages.run('{"packages":{"node_modules/a":{"version":"1.0.0"}}}');

    assert.deepStrictEqual(packages, { "node_modules/a": { version: "1.0.0" } });
  });

  it("refuses a lockfile without packages", function () {
    assert.throws(() => readLockedPackages.run("{}"), /no `packages`/);
  });

  it("refuses an entry that is no object", function () {
    assert.throws(() => readLockedPackages.run('{"packages":{"node_modules/a":1}}'), /broken entry: node_modules\/a/);
  });

  it("refuses a file that holds no object", function () {
    assert.throws(() => readLockedPackages.run("[]"), /no JSON object/);
  });
});
