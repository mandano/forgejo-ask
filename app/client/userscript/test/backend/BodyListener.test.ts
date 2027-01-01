import assert from "node:assert";
import { describe, it } from "node:test";
import BodyListener from "../../src/backend/BodyListener";

describe("BodyListener", function () {
  it("joins the pieces of the body", function () {
    const listener = new BodyListener();
    listener.onStatus(200);

    listener.onText("{\"a\":");
    listener.onText("1}");

    assert.strictEqual(listener.body, "{\"a\":1}");
  });

  it("succeeds with a 2xx status", function () {
    const listener = new BodyListener();

    listener.onStatus(204);

    assert.strictEqual(listener.succeeded, true);
  });

  it("fails with an error status", function () {
    const listener = new BodyListener();

    listener.onStatus(401);

    assert.strictEqual(listener.succeeded, false);
  });

  it("has no outage with a 2xx status", function () {
    const listener = new BodyListener();

    listener.onStatus(200);

    assert.strictEqual(listener.outage, undefined);
  });

  it("tells that the secret was rejected for status 401", function () {
    const listener = new BodyListener();

    listener.onStatus(401);

    assert.strictEqual(listener.outage, "secret-rejected");
  });

  it("tells of an error for another error status", function () {
    const listener = new BodyListener();

    listener.onStatus(403);

    assert.strictEqual(listener.outage, "error");
  });

  it("fails before any status", function () {
    assert.strictEqual(new BodyListener().succeeded, false);
  });
});
