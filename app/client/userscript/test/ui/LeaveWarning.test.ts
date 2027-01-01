import assert from "node:assert";
import { describe, it } from "node:test";
import LeaveWarning from "../../src/ui/LeaveWarning";
import LeaveEvent from "./LeaveEvent";
import LeaveTarget from "./LeaveTarget";

describe("LeaveWarning", function () {
  it("listens for beforeunload while an answer is arriving", function () {
    const target = new LeaveTarget();

    new LeaveWarning(target).begin();

    assert.strictEqual(target.listeners.length, 1);
  });

  it("asks the browser to confirm leaving while an answer is arriving", function () {
    const target = new LeaveTarget();
    new LeaveWarning(target).begin();
    const event = new LeaveEvent();

    target.fire(event);

    assert.strictEqual(event.defaultPrevented, true);
  });

  it("sets the legacy returnValue too, for older browsers", function () {
    const target = new LeaveTarget();
    new LeaveWarning(target).begin();
    const event = new LeaveEvent();

    target.fire(event);

    assert.strictEqual(typeof event.returnValue, "string");
  });

  it("stops listening once the answer has settled", function () {
    const target = new LeaveTarget();
    const warning = new LeaveWarning(target);
    warning.begin();

    warning.end();

    assert.strictEqual(target.listeners.length, 0);
  });

  it("listens only once for two answers at a time", function () {
    const target = new LeaveTarget();
    const warning = new LeaveWarning(target);

    warning.begin();
    warning.begin();

    assert.strictEqual(target.listeners.length, 1);
  });

  it("keeps listening until the last of two answers has settled", function () {
    const target = new LeaveTarget();
    const warning = new LeaveWarning(target);
    warning.begin();
    warning.begin();

    warning.end();

    assert.strictEqual(target.listeners.length, 1);
  });

  it("ignores an end without a begin", function () {
    const target = new LeaveTarget();
    const warning = new LeaveWarning(target);
    warning.end();

    warning.begin();

    assert.strictEqual(target.listeners.length, 1);
  });

  it("doesn't listen before any answer", function () {
    const target = new LeaveTarget();

    new LeaveWarning(target);

    assert.strictEqual(target.listeners.length, 0);
  });
});
