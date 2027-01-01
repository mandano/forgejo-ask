import assert from "node:assert";
import { describe, it } from "node:test";
import RelayFetch from "../../src/relay/RelayFetch";

describe("RelayFetch", function () {
  async function sent(init?: RequestInit): Promise<RequestInit> {
    const inits: (RequestInit | undefined)[] = [];
    const relayFetch = new RelayFetch(async function (_url, options) {
      inits.push(options);
      return new Response("");
    });

    await relayFetch.run("http://127.0.0.1:8787/", init);

    const first = inits[0];
    if (first === undefined) {
      assert.fail("fetch should have been called with options");
    }
    return first;
  }

  it("follows no redirect", async function () {
    const init = await sent();

    assert.strictEqual(init.redirect, "error");
  });

  it("sends no cookies", async function () {
    const init = await sent();

    assert.strictEqual(init.credentials, "omit");
  });

  it("keeps the request's own options", async function () {
    const init = await sent({ method: "DELETE" });

    assert.strictEqual(init.method, "DELETE");
  });
});
