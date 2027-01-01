import assert from "node:assert";
import { describe, it } from "node:test";
import ChatContentReader from "../../../src/providers/openai-compatible/ChatContentReader";
import UnreadableChatContentError from "../../../src/providers/openai-compatible/UnreadableChatContentError";

describe("ChatContentReader", function () {
  const reader = new ChatContentReader();
  const thinking = { type: "thinking", thinking: [{ type: "text", text: "hmm" }] };

  function assertUnreadable(content: unknown): void {
    assert.throws(function () {
      reader.read(content);
    }, UnreadableChatContentError);
  }

  it("reads a string", function () {
    assert.strictEqual(reader.read("Hello"), "Hello");
  });

  it("reads an empty string as no text", function () {
    assert.strictEqual(reader.read(""), undefined);
  });

  it("reads missing content as no text", function () {
    assert.strictEqual(reader.read(undefined), undefined);
  });

  it("reads null content as no text", function () {
    assert.strictEqual(reader.read(null), undefined);
  });

  it("reads the text parts of a list", function () {
    const text = reader.read([{ type: "text", text: "This " }, { type: "text", text: "change" }]);

    assert.strictEqual(text, "This change");
  });

  it("skips thinking parts", function () {
    assert.strictEqual(reader.read([thinking]), undefined);
  });

  it("reads the text after a thinking part in the same list", function () {
    const text = reader.read([thinking, { type: "text", text: "This change" }]);

    assert.strictEqual(text, "This change");
  });

  it("reads an empty list as no text", function () {
    assert.strictEqual(reader.read([]), undefined);
  });

  it("throws on a part of an unknown type", function () {
    assertUnreadable([{ type: "image_url", image_url: { url: "data:" } }]);
  });

  it("throws on a text part without text", function () {
    assertUnreadable([{ type: "text", text: 3 }]);
  });

  it("throws on a part that is not an object", function () {
    assertUnreadable(["text"]);
  });

  it("throws on content that is neither a string nor a list", function () {
    assertUnreadable({ text: "x" });
  });
});
