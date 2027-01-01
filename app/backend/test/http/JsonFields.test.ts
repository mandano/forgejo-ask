import assert from "node:assert";
import { describe, it } from "node:test";
import InvalidFieldError from "../../src/http/InvalidFieldError";
import JsonFields from "../../src/http/JsonFields";

describe("JsonFields", function () {
  const fields = new JsonFields();

  it("reads a string", function () {
    assert.strictEqual(fields.string({ title: "t" }, "title"), "t");
  });

  it("names the field with its label", function () {
    assert.throws(() => fields.string({ title: 1 }, "title", "target.title"), new InvalidFieldError("target.title must be a string"));
  });

  it("reads a boolean", function () {
    assert.strictEqual(fields.boolean({ trimmed: false }, "trimmed"), false);
  });

  it("rejects a boolean as text", function () {
    assert.throws(() => fields.boolean({ trimmed: "false" }, "trimmed"), /trimmed must be a boolean/);
  });

  it("reads a positive integer", function () {
    assert.strictEqual(fields.positiveInteger({ pr: 4 }, "pr"), 4);
  });

  it("rejects zero as a positive integer", function () {
    assert.throws(() => fields.positiveInteger({ pr: 0 }, "pr"), /pr must be a positive integer/);
  });

  it("rejects a fraction as a positive integer", function () {
    assert.throws(() => fields.positiveInteger({ pr: 1.5 }, "pr"), /pr must be a positive integer/);
  });

  it("counts a missing field as missing", function () {
    assert.strictEqual(fields.isMissing({}, "text"), true);
  });

  it("counts null as missing", function () {
    assert.strictEqual(fields.isMissing({ text: null }, "text"), true);
  });

  it("counts an empty string as present", function () {
    assert.strictEqual(fields.isMissing({ text: "" }, "text"), false);
  });
});
