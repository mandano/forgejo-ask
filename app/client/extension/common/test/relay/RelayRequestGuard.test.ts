import assert from "node:assert";
import { describe, it } from "node:test";
import BackendUrlPolicy from "../../src/relay/BackendUrlPolicy";
import LoopbackUrlPolicy from "../../src/relay/LoopbackUrlPolicy";
import RelayRequestGuard from "../../src/relay/RelayRequestGuard";
import BackendAddress from "./BackendAddress";

describe("RelayRequestGuard", function () {
  const urls = new BackendUrlPolicy(new LoopbackUrlPolicy(), new BackendAddress(BackendAddress.URL));
  const guard = new RelayRequestGuard(urls);
  const request = { method: "POST", url: "http://127.0.0.1:8787/v1/questions", headers: { a: "b" }, body: "{}" };

  it("accepts a request to the backend", async function () {
    assert.deepStrictEqual(await guard.check(request), request);
  });

  for (const method of ["GET", "DELETE"]) {
    it(`accepts a ${method} without a body`, async function () {
      const checked = await guard.check({ method, url: request.url, headers: {} });

      assert.deepStrictEqual(checked, { method, url: request.url, headers: {}, body: undefined });
    });
  }

  it("drops fields it doesn't know", async function () {
    const checked = await guard.check({ ...request, mode: "no-cors" });

    assert.deepStrictEqual(checked, request);
  });

  it("refuses a URL off this machine", async function () {
    assert.strictEqual(await guard.check({ ...request, url: "http://192.168.1.1/" }), undefined);
  });

  it("refuses a URL of this machine that isn't the backend's API", async function () {
    assert.strictEqual(await guard.check({ ...request, url: "http://127.0.0.1:3000/" }), undefined);
  });

  it("refuses a method the client doesn't use", async function () {
    assert.strictEqual(await guard.check({ ...request, method: "PUT" }), undefined);
  });

  for (const value of [
    undefined,
    null,
    "GET",
    {},
    { ...request, url: 1 },
    { ...request, headers: null },
    { ...request, headers: { a: 1 } },
    { ...request, body: {} },
    { ...request, body: null },
  ]) {
    it(`refuses the malformed ${JSON.stringify(value)}`, async function () {
      assert.strictEqual(await guard.check(value), undefined);
    });
  }
});
