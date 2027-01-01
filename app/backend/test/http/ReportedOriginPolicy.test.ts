import assert from "node:assert";
import { describe, it } from "node:test";
import ReportedOriginPolicy from "../../src/http/ReportedOriginPolicy";

describe("ReportedOriginPolicy", function () {
  const own = "http://localhost:3000";
  const codeberg = "https://codeberg.org";
  const several = new ReportedOriginPolicy([own, codeberg]);

  it("accepts any allowed origin", function () {
    assert.deepStrictEqual(several.check(codeberg), { valid: true, origin: codeberg });
  });

  it("rejects an origin that isn't allowed", function () {
    assert.strictEqual(several.check("https://evil.example").valid, false);
  });

  it("rejects an origin that isn't a string", function () {
    assert.strictEqual(several.check([own]).valid, false);
  });

  it("takes the only instance when an older client reports none", function () {
    assert.deepStrictEqual(new ReportedOriginPolicy([own]).check(undefined), { valid: true, origin: own });
  });

  it("requires the origin with several instances", function () {
    const result = several.check(null);
    if (result.valid) {
      assert.fail("a missing origin should be refused");
    }

    assert.match(result.error, /update the userscript/);
  });
});
