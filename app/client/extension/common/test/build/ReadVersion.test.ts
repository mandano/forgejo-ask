import assert from "node:assert";
import { describe, it } from "node:test";
import ReadVersion from "../../src/build/ReadVersion";

describe("ReadVersion", function () {
  it("leaves the mark for uncommitted changes out of the manifest's version", function () {
    const { version } = new ReadVersion().run("chrome-extension");

    assert.match(version, /^\d+\.\d+\.\d+(\.\d+)?$/);
  });

  it("takes a given version as it is", function () {
    const version = new ReadVersion("1.2.3.4").run("firefox-extension");

    assert.deepStrictEqual(version, { version: "1.2.3.4", label: "1.2.3.4" });
  });
});
