import assert from "node:assert";
import { describe, it } from "node:test";
import OriginListGuard from "../../src/trust/OriginListGuard";

describe("OriginListGuard", function () {
  const guard = new OriginListGuard();

  it("keeps origins", function () {
    const origins = guard.check(["https://codeberg.org", "http://localhost:3000"]);

    assert.deepStrictEqual(origins, ["https://codeberg.org", "http://localhost:3000"]);
  });

  it("takes anything but an array as an empty list", function () {
    assert.deepStrictEqual(guard.check({ 0: "https://codeberg.org" }), []);
  });

  it("drops what isn't a string", function () {
    assert.deepStrictEqual(guard.check([1, null, "https://codeberg.org"]), ["https://codeberg.org"]);
  });

  it("drops a URL with a path", function () {
    assert.deepStrictEqual(guard.check(["https://codeberg.org/user"]), []);
  });

  it("drops the opaque origin", function () {
    assert.deepStrictEqual(guard.check(["null"]), []);
  });

  it("drops duplicates", function () {
    assert.deepStrictEqual(guard.check(["https://codeberg.org", "https://codeberg.org"]), ["https://codeberg.org"]);
  });
});
