import assert from "node:assert";
import { describe, it } from "node:test";
import StatusListener from "../../src/backend/StatusListener";

describe("StatusListener", function () {
  it("succeeds on a 2xx status", function () {
    const listener = new StatusListener();

    listener.onStatus(204);

    assert.strictEqual(listener.succeeded, true);
  });

  it("fails on an error status", function () {
    const listener = new StatusListener();

    listener.onStatus(500);

    assert.strictEqual(listener.succeeded, false);
  });

  it("fails without a status", function () {
    assert.strictEqual(new StatusListener().succeeded, false);
  });
});
