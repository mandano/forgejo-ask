import assert from "node:assert";
import { describe, it } from "node:test";
import WindowTimer from "../../src/timing/WindowTimer";

describe("WindowTimer", function () {
  it("schedules the wait with the given delay", function () {
    const delays: number[] = [];
    const timer = new WindowTimer(function (_callback: () => void, milliseconds: number) {
      delays.push(milliseconds);
    });

    void timer.wait(250);

    assert.deepStrictEqual(delays, [250]);
  });

  it("resolves when the timeout fires", async function () {
    const callbacks: (() => void)[] = [];
    const timer = new WindowTimer(function (callback: () => void) {
      callbacks.push(callback);
    });
    let resolved = false;
    const waiting = timer.wait(250).then(function () {
      resolved = true;
    });

    callbacks[0]?.();
    await waiting;

    assert.strictEqual(resolved, true);
  });
});
