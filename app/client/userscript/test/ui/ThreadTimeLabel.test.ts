import assert from "node:assert";
import { describe, it } from "node:test";
import ThreadTimeLabel from "../../src/ui/ThreadTimeLabel";

describe("ThreadTimeLabel", function () {
  const label = new ThreadTimeLabel();

  it("shows the time in the browser's time zone, to the minute", function () {
    // Built from local parts, so the test passes in any time zone.
    const time = new Date(2026, 11, 3, 9, 5, 42);

    assert.strictEqual(label.format(time.toISOString()), "2026-12-03 09:05");
  });

  it("shows an unreadable time as stored", function () {
    assert.strictEqual(label.format("yesterday"), "yesterday");
  });
});
