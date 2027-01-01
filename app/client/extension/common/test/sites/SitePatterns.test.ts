import assert from "node:assert";
import { describe, it } from "node:test";
import SitePatterns from "../../src/sites/SitePatterns";

describe("SitePatterns", function () {
  const patterns = new SitePatterns();

  it("asks for the whole host", function () {
    assert.strictEqual(patterns.permission("https://codeberg.org"), "https://codeberg.org/*");
  });

  it("matches the pages with Ask buttons", function () {
    assert.deepStrictEqual(patterns.pages("https://codeberg.org"), [
      "https://codeberg.org/*/*/pulls/*/files*",
      "https://codeberg.org/*/*/pulls/*/commits/*",
      "https://codeberg.org/*/*/commit/*",
      "https://codeberg.org/*/*/src/*",
    ]);
  });

  it("leaves the port out of the permission, since Firefox ignores a pattern with one", function () {
    assert.strictEqual(patterns.permission("http://localhost:3000"), "http://localhost/*");
  });

  it("leaves the port out of the pages", function () {
    assert.strictEqual(patterns.pages("http://localhost:3000")[2], "http://localhost/*/*/commit/*");
  });
});
