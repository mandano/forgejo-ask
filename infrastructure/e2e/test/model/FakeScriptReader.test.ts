import assert from "node:assert";
import { describe, it } from "node:test";
import FakeScriptReader from "../../src/model/FakeScriptReader";

describe("FakeScriptReader", function () {
  const reader = new FakeScriptReader();

  it("reads an answer with its tool calls", function () {
    const script = { answer: "Yes.", calls: [{ name: "Read", input: { file_path: "src/a.ts" } }] };

    assert.deepStrictEqual(reader.read(script), script);
  });

  it("refuses a script without an answer", function () {
    assert.strictEqual(reader.read({ calls: [] }), undefined);
  });

  it("refuses a script without a list of calls", function () {
    assert.strictEqual(reader.read({ answer: "Yes." }), undefined);
  });

  it("refuses a call whose input holds no text", function () {
    assert.strictEqual(reader.read({ answer: "Yes.", calls: [{ name: "Read", input: { file_path: 1 } }] }), undefined);
  });

  it("refuses a body that isn't an object", function () {
    assert.strictEqual(reader.read("text"), undefined);
  });
});
