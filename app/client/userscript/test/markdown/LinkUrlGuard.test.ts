import assert from "node:assert";
import { describe, it } from "node:test";
import LinkUrlGuard from "../../src/markdown/LinkUrlGuard";

describe("LinkUrlGuard", function () {
  const guard = new LinkUrlGuard();

  it("lets an https URL through", function () {
    assert.strictEqual(guard.check("https://example.org/a?b=1"), "https://example.org/a?b=1");
  });

  it("lets a mailto URL through", function () {
    assert.strictEqual(guard.check("mailto:someone@example.org"), "mailto:someone@example.org");
  });

  it("rejects a javascript URL", function () {
    assert.strictEqual(guard.check("javascript:alert(1)"), undefined);
  });

  it("rejects a javascript URL in mixed case", function () {
    assert.strictEqual(guard.check("JavaScript:alert(1)"), undefined);
  });

  it("rejects a data URL", function () {
    assert.strictEqual(guard.check("data:text/html,<b>x</b>"), undefined);
  });

  it("rejects a relative URL", function () {
    assert.strictEqual(guard.check("/user/settings"), undefined);
  });
});
