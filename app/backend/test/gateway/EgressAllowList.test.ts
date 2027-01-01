import assert from "node:assert";
import { describe, it } from "node:test";
import EgressAllowList from "../../src/gateway/EgressAllowList";

describe("EgressAllowList", function () {
  const list = new EgressAllowList([{ host: "api.anthropic.com", port: 443 }, { host: "localhost", port: 3000 }]);

  it("allows a listed host and port", function () {
    assert.strictEqual(list.allows({ host: "localhost", port: 3000 }), true);
  });

  it("denies another port of a listed host", function () {
    assert.strictEqual(list.allows({ host: "localhost", port: 22 }), false);
  });

  it("denies a subdomain of a listed host", function () {
    assert.strictEqual(list.allows({ host: "x.api.anthropic.com", port: 443 }), false);
  });

  it("denies a host that only ends like a listed one", function () {
    assert.strictEqual(list.allows({ host: "evilapi.anthropic.com", port: 443 }), false);
  });

  it("names the targets", function () {
    assert.strictEqual(list.describe(), "api.anthropic.com:443, localhost:3000");
  });

  it("says so when it is empty", function () {
    assert.strictEqual(new EgressAllowList([]).describe(), "nothing");
  });
});
