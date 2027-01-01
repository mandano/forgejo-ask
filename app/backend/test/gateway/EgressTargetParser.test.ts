import assert from "node:assert";
import { describe, it } from "node:test";
import EgressTargetParser from "../../src/gateway/EgressTargetParser";

describe("EgressTargetParser", function () {
  const parser = new EgressTargetParser();

  it("reads a host and port", function () {
    const target = parser.fromAuthority("api.anthropic.com:443");

    assert.deepStrictEqual(target, { host: "api.anthropic.com", port: 443 });
  });

  it("reads port 80, which URL leaves out", function () {
    const target = parser.fromAuthority("git.example.org:80");

    assert.deepStrictEqual(target, { host: "git.example.org", port: 80 });
  });

  it("puts the host in lower case", function () {
    const target = parser.fromAuthority("API.Anthropic.com:443");

    assert.deepStrictEqual(target, { host: "api.anthropic.com", port: 443 });
  });

  it("reads an IPv6 address in brackets", function () {
    const target = parser.fromAuthority("[::1]:5000");

    assert.deepStrictEqual(target, { host: "[::1]", port: 5000 });
  });

  for (const authority of [undefined, "", "api.anthropic.com", "a@b.example:443", "a.example:443/x", "a.example:99999", "http://a.example:80"]) {
    it(`finds no target in ${JSON.stringify(authority)}`, function () {
      const target = parser.fromAuthority(authority);

      assert.strictEqual(target, undefined);
    });
  }

  it("uses the scheme's port for a URL without one", function () {
    const target = parser.fromUrl("https://codeberg.org/a/b.git");

    assert.deepStrictEqual(target, { host: "codeberg.org", port: 443 });
  });

  it("finds no target in a path", function () {
    const target = parser.fromUrl("/v1/capabilities");

    assert.strictEqual(target, undefined);
  });

  it("finds no target in a URL of another scheme", function () {
    const target = parser.fromUrl("ftp://a.example/x");

    assert.strictEqual(target, undefined);
  });
});
