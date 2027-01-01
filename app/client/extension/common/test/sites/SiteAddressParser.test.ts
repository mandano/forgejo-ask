import assert from "node:assert";
import { describe, it } from "node:test";
import SiteAddressParser from "../../src/sites/SiteAddressParser";

describe("SiteAddressParser", function () {
  const parser = new SiteAddressParser();

  it("reads the origin from a page's address", function () {
    assert.strictEqual(parser.parse("https://codeberg.org/forgejo/forgejo/pulls/1/files"), "https://codeberg.org");
  });

  it("keeps the port", function () {
    assert.strictEqual(parser.parse("http://localhost:3000"), "http://localhost:3000");
  });

  it("ignores spaces around a pasted address", function () {
    assert.strictEqual(parser.parse("  https://codeberg.org \n"), "https://codeberg.org");
  });

  it("refuses a host without a protocol", function () {
    assert.strictEqual(parser.parse("codeberg.org"), undefined);
  });

  it("refuses a host and port without a protocol, which parse as a URL", function () {
    assert.strictEqual(parser.parse("localhost:3000"), undefined);
  });

  it("refuses a wildcard host, which would ask for many sites at once", function () {
    assert.strictEqual(parser.parse("https://*.example.org"), undefined);
  });

  it("refuses other protocols", function () {
    assert.strictEqual(parser.parse("file:///etc/passwd"), undefined);
  });
});
