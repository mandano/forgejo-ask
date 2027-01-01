import assert from "node:assert";
import { describe, it } from "node:test";
import Poller from "../../src/timing/Poller";
import Timer from "./Timer";

describe("Poller", function () {
  it("returns a result found at once without waiting", async function () {
    const timer = new Timer();
    const poller = new Poller(timer, 100, 3);

    const found = await poller.until(() => "box");

    assert.deepStrictEqual([found, timer.waits], ["box", []]);
  });

  it("waits the interval between attempts", async function () {
    const timer = new Timer();
    const poller = new Poller(timer, 100, 3);
    const results = [undefined, undefined, "box"];

    const found = await poller.until(() => results.shift());

    assert.deepStrictEqual([found, timer.waits], ["box", [100, 100]]);
  });

  it("gives up after the last attempt", async function () {
    const timer = new Timer();
    const poller = new Poller(timer, 100, 3);
    let probes = 0;

    const found = await poller.until(function () {
      probes++;
      return undefined;
    });

    assert.deepStrictEqual([found, probes, timer.waits.length], [undefined, 3, 2]);
  });
});
