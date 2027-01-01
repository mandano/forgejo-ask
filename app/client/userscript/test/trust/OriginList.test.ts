import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import OriginList from "../../src/trust/OriginList";
import OriginListGuard from "../../src/trust/OriginListGuard";
import ValueStore from "../settings/ValueStore";

describe("OriginList", function () {
  const KEY = "origins";
  let values: ValueStore;
  let list: OriginList;

  beforeEach(function () {
    values = new ValueStore();
    list = new OriginList(values, KEY, new OriginListGuard());
  });

  it("is empty when nothing is stored", function () {
    assert.deepStrictEqual(list.all(), []);
  });

  it("is empty when the stored value isn't JSON", function () {
    values.set(KEY, "{");

    assert.deepStrictEqual(list.all(), []);
  });

  it("is empty when the stored value isn't a string", function () {
    values.values.set(KEY, ["https://codeberg.org"]);

    assert.deepStrictEqual(list.all(), []);
  });

  it("has an added origin", function () {
    list.add("https://codeberg.org");

    assert.strictEqual(list.has("https://codeberg.org"), true);
  });

  it("doesn't have the same host with another scheme", function () {
    list.add("https://codeberg.org");

    assert.strictEqual(list.has("http://codeberg.org"), false);
  });

  it("adds an origin once", function () {
    list.add("https://codeberg.org");
    list.add("https://codeberg.org");

    assert.deepStrictEqual(list.all(), ["https://codeberg.org"]);
  });

  it("keeps the other origins when one is removed", function () {
    list.add("https://codeberg.org");
    list.add("http://localhost:3000");

    list.remove("https://codeberg.org");

    assert.deepStrictEqual(list.all(), ["http://localhost:3000"]);
  });

  it("leaves no value behind once it is empty", function () {
    list.add("https://codeberg.org");

    list.remove("https://codeberg.org");

    assert.strictEqual(values.values.has(KEY), false);
  });
});
