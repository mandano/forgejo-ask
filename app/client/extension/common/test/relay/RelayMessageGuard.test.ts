import assert from "node:assert";
import { describe, it } from "node:test";
import RelayMessageGuard from "../../src/relay/RelayMessageGuard";

describe("RelayMessageGuard", function () {
  const guard = new RelayMessageGuard();

  for (const message of [{ type: "status", status: 200 }, { type: "text", text: "a" }, { type: "end" }, { type: "error" }]) {
    it(`accepts ${JSON.stringify(message)}`, function () {
      assert.deepStrictEqual(guard.check(message), message);
    });
  }

  for (const message of [undefined, null, "end", {}, { type: "other" }, { type: "status" }, { type: "status", status: "200" }, { type: "text", text: 1 }]) {
    it(`refuses ${JSON.stringify(message)}`, function () {
      assert.strictEqual(guard.check(message), undefined);
    });
  }
});
