import assert from "node:assert";
import { describe, it } from "node:test";
import UnreadableChatContentError from "../../../src/providers/openai-compatible/UnreadableChatContentError";

describe("UnreadableChatContentError", function () {
  it("is named after its class", function () {
    const error = new UnreadableChatContentError();

    assert.strictEqual(error.name, "UnreadableChatContentError");
  });

  it("holds no content of the chunk", function () {
    const error = new UnreadableChatContentError();

    assert.strictEqual(error.message, "The chunk's content has a shape the backend can't read");
  });
});
