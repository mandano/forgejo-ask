import assert from "node:assert";
import { describe, it } from "node:test";
import ChatChunkReader from "../../../src/providers/openai-compatible/ChatChunkReader";
import ChatContentReader from "../../../src/providers/openai-compatible/ChatContentReader";
import UnreadableChatContentError from "../../../src/providers/openai-compatible/UnreadableChatContentError";

describe("ChatChunkReader", function () {
  const reader = new ChatChunkReader(new ChatContentReader());

  it("reads the text of the first choice", function () {
    const chunk = reader.read({ choices: [{ delta: { content: "Hel" }, finish_reason: null }] });

    assert.deepStrictEqual(chunk, { text: "Hel", finishReason: undefined });
  });

  it("reads the finish reason of the first choice", function () {
    const chunk = reader.read({ choices: [{ delta: {}, finish_reason: "content_filter" }] });

    assert.deepStrictEqual(chunk, { text: undefined, finishReason: "content_filter" });
  });

  it("reads empty content as no text", function () {
    const chunk = reader.read({ choices: [{ delta: { content: "" }, finish_reason: null }] });

    assert.deepStrictEqual(chunk, { text: undefined, finishReason: undefined });
  });

  it("reads a choice without a delta as no text", function () {
    const chunk = reader.read({ choices: [{ finish_reason: "stop" }] });

    assert.deepStrictEqual(chunk, { text: undefined, finishReason: "stop" });
  });

  it("reads a chunk without choices, such as a usage chunk, as empty", function () {
    const chunk = reader.read({ choices: [], usage: { total_tokens: 3 } });

    assert.deepStrictEqual(chunk, { text: undefined, finishReason: undefined });
  });

  it("reads an unknown shape as empty", function () {
    const chunk = reader.read({ message: { content: "elsewhere" } });

    assert.deepStrictEqual(chunk, { text: undefined, finishReason: undefined });
  });

  it("reads a chunk that is not an object as empty", function () {
    const chunk = reader.read("text");

    assert.deepStrictEqual(chunk, { text: undefined, finishReason: undefined });
  });

  it("reads the text parts of content sent as a list", function () {
    const content = [{ type: "thinking", thinking: [{ type: "text", text: "hmm" }] }, { type: "text", text: "This change" }];

    const chunk = reader.read({ choices: [{ delta: { content }, finish_reason: null }] });

    assert.deepStrictEqual(chunk, { text: "This change", finishReason: undefined });
  });

  it("throws on content it can't read", function () {
    assert.throws(function () {
      reader.read({ choices: [{ delta: { content: { text: "x" } }, finish_reason: null }] });
    }, UnreadableChatContentError);
  });
});
