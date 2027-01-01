import assert from "node:assert";
import { describe, it } from "node:test";
import JsonParser from "../../src/http/JsonParser";

describe("JsonParser", function () {
  const parser = new JsonParser();

  it("parses valid JSON", function () {
    assert.deepStrictEqual(parser.parse('{"a":1}'), { a: 1 });
  });

  it("returns undefined for malformed JSON", function () {
    assert.strictEqual(parser.parse("{"), undefined);
  });
});
