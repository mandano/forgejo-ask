import assert from "node:assert";
import { describe, it } from "node:test";
import NoThreadPresence from "../../src/ui/NoThreadPresence";

describe("NoThreadPresence", function () {
  it("knows no thread", function () {
    assert.strictEqual(new NoThreadPresence().hasThread(), false);
  });
});
