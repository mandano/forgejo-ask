import assert from "node:assert";
import { describe, it } from "node:test";
import KeyedLock from "../../src/files/KeyedLock";

describe("KeyedLock", function () {
  it("runs tasks with the same key one after another", async function () {
    const lock = new KeyedLock();
    const order: string[] = [];
    let release = function (): void {};
    const gate = new Promise<void>(function (resolve) {
      release = resolve;
    });

    const first = lock.run("a", async function () {
      order.push("first start");
      await gate;
      order.push("first end");
    });
    const second = lock.run("a", async function () {
      order.push("second");
    });
    release();
    await Promise.all([first, second]);

    assert.deepStrictEqual(order, ["first start", "first end", "second"]);
  });

  it("runs the next task after a failed one", async function () {
    const lock = new KeyedLock();

    const failed = lock.run("a", async function () {
      throw new Error("boom");
    });
    const next = lock.run("a", async function () {
      return 2;
    });

    await assert.rejects(failed, /boom/);
    assert.strictEqual(await next, 2);
  });

  it("returns the task's value", async function () {
    const lock = new KeyedLock();

    const value = await lock.run("a", async function () {
      return "v";
    });

    assert.strictEqual(value, "v");
  });
});
