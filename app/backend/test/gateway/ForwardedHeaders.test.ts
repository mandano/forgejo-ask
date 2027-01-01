import assert from "node:assert";
import { describe, it } from "node:test";
import ForwardedHeaders from "../../src/gateway/ForwardedHeaders";

describe("ForwardedHeaders", function () {
  const headers = new ForwardedHeaders();

  it("keeps the end-to-end headers", function () {
    const selected = headers.select({ authorization: "Basic x", "transfer-encoding": "chunked", "set-cookie": ["a", "b"] });

    assert.deepStrictEqual(selected, { authorization: "Basic x", "transfer-encoding": "chunked", "set-cookie": ["a", "b"] });
  });

  it("drops the headers of the connection to the proxy", function () {
    const selected = headers.select({ "proxy-connection": "keep-alive", "keep-alive": "timeout=5", "proxy-authorization": "Basic x" });

    assert.deepStrictEqual(selected, {});
  });

  it("drops the headers that Connection names", function () {
    const selected = headers.select({ connection: "close, X-Hop", "x-hop": "1", accept: "*/*" });

    assert.deepStrictEqual(selected, { accept: "*/*" });
  });
});
