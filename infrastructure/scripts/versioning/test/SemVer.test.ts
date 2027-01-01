import assert from "node:assert";
import { describe, it } from "node:test";
import SemVer from "../src/SemVer";

describe("SemVer", function () {
  it("parses major, minor and patch", function () {
    const version = SemVer.parse("1.22.333");

    if (version === undefined) {
      assert.fail("version should not be undefined");
    }

    assert.deepStrictEqual([version.major, version.minor, version.patch], [1, 22, 333]);
  });

  it("parses zeros", function () {
    const version = SemVer.parse("0.0.0");

    if (version === undefined) {
      assert.fail("version should not be undefined");
    }

    assert.strictEqual(version.toString(), "0.0.0");
  });

  it("rejects a leading zero", function () {
    assert.strictEqual(SemVer.parse("1.02.3"), undefined);
  });

  it("rejects a leading v", function () {
    assert.strictEqual(SemVer.parse("v1.2.3"), undefined);
  });

  it("rejects a pre-release part", function () {
    assert.strictEqual(SemVer.parse("1.2.3-beta.1"), undefined);
  });

  it("rejects a fourth number", function () {
    assert.strictEqual(SemVer.parse("1.2.3.4"), undefined);
  });

  it("rejects a missing number", function () {
    assert.strictEqual(SemVer.parse("1.2"), undefined);
  });

  it("rejects surrounding whitespace", function () {
    assert.strictEqual(SemVer.parse(" 1.2.3\n"), undefined);
  });
});
