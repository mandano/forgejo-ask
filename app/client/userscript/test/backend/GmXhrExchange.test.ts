import assert from "node:assert";
import { describe, it } from "node:test";
import GmXhrExchange from "../../src/backend/GmXhrExchange";
import TransportListener from "./TransportListener";

describe("GmXhrExchange", function () {
  it("waits for a status before forwarding text", function () {
    const listener = new TransportListener();
    const exchange = new GmXhrExchange(listener);

    exchange.update({ status: 0, readyState: 1, responseText: "" });

    assert.deepStrictEqual([listener.statuses, listener.texts], [[], []]);
  });

  it("forwards nothing when the text did not grow", function () {
    const listener = new TransportListener();
    const exchange = new GmXhrExchange(listener);
    exchange.update({ status: 200, readyState: 3, responseText: "a" });

    exchange.update({ status: 200, readyState: 4, responseText: "a" });

    assert.deepStrictEqual(listener.texts, ["a"]);
  });
});
