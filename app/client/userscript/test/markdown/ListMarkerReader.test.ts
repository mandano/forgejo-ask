import assert from "node:assert";
import { describe, it } from "node:test";
import ListMarkerReader from "../../src/markdown/ListMarkerReader";

describe("ListMarkerReader", function () {
  const reader = new ListMarkerReader();

  it("reads a bullet", function () {
    assert.deepStrictEqual(reader.read("- item"), { indent: 0, ordered: false, number: 1, width: 2 });
  });

  it("reads a number, its indent and the spaces after it", function () {
    assert.deepStrictEqual(reader.read(" 12.  item"), { indent: 1, ordered: true, number: 12, width: 6 });
  });

  it("reads an empty item", function () {
    assert.deepStrictEqual(reader.read("-"), { indent: 0, ordered: false, number: 1, width: 1 });
  });

  it("needs a space after the marker", function () {
    assert.strictEqual(reader.read("-item"), undefined);
  });

  it("doesn't read code indented by four spaces", function () {
    assert.strictEqual(reader.read("    - item"), undefined);
  });
});
