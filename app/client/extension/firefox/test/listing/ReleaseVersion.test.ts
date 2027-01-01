import assert from "node:assert";
import { describe, it } from "node:test";
import ReleaseVersion from "../../src/listing/ReleaseVersion";

describe("ReleaseVersion", function () {
  const releaseVersion = new ReleaseVersion();

  it("takes three numbers for a release", function () {
    assert.strictEqual(releaseVersion.isRelease({ version: "0.1.18", label: "0.1.18" }), true);
  });

  for (const { reason, version, label } of [
    { reason: "a build some commits after a release", version: "0.1.18.3", label: "0.1.18.3" },
    { reason: "a release with uncommitted changes", version: "0.1.18", label: "0.1.18+dirty" },
    { reason: "a build after a release with uncommitted changes", version: "0.1.18.3", label: "0.1.18.3+dirty" },
    { reason: "something that is no version", version: "", label: "" },
  ]) {
    it(`refuses ${reason}`, function () {
      assert.strictEqual(releaseVersion.isRelease({ version, label }), false);
    });
  }
});
