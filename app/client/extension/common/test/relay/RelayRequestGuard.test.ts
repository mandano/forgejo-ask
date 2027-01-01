import assert from "node:assert";
import { describe, it } from "node:test";
import LoopbackUrlPolicy from "../../src/relay/LoopbackUrlPolicy";
import RelayRequestGuard from "../../src/relay/RelayRequestGuard";

describe("RelayRequestGuard", function () {
  const guard = new RelayRequestGuard(new LoopbackUrlPolicy());
  const request = { method: "POST", url: "http://127.0.0.1:8787/v1/questions", headers: { a: "b" }, body: "{}" };

  it("accepts a request to the backend", function () {
    assert.deepStrictEqual(guard.check(request), request);
  });

  for (const method of ["GET", "DELETE"]) {
    it(`accepts a ${method} without a body`, function () {
      const checked = guard.check({ method, url: request.url, headers: {} });

      assert.deepStrictEqual(checked, { method, url: request.url, headers: {}, body: undefined });
    });
  }

  it("drops fields it doesn't know", function () {
    const checked = guard.check({ ...request, mode: "no-cors" });

    assert.deepStrictEqual(checked, request);
  });

  it("refuses a URL off this machine", function () {
    assert.strictEqual(guard.check({ ...request, url: "http://192.168.1.1/" }), undefined);
  });

  it("refuses a method the client doesn't use", function () {
    assert.strictEqual(guard.check({ ...request, method: "PUT" }), undefined);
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
    it(`refuses the malformed ${JSON.stringify(value)}`, function () {
      assert.strictEqual(guard.check(value), undefined);
    });
  }
});
