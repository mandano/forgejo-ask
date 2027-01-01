import assert from "node:assert";
import { describe, it } from "node:test";
import CommentDraftBuilder from "../../src/comment/CommentDraftBuilder";
import CreateThread from "../threads/CreateThread";

describe("CommentDraftBuilder", function () {
  const builder = new CommentDraftBuilder();

  it("uses the last answer", function () {
    const thread = new CreateThread().run({
      turns: [
        { role: "user", text: "Why?" },
        { role: "assistant", text: "Because." },
        { role: "user", text: "Shorter?" },
        { role: "assistant", text: "Cache miss." },
      ],
    });

    assert.strictEqual(builder.build(thread), "Cache miss.");
  });

  it("trims the answer", function () {
    const thread = new CreateThread().run({
      turns: [
        { role: "user", text: "Why?" },
        { role: "assistant", text: "\n  Because.  \n" },
      ],
    });

    assert.strictEqual(builder.build(thread), "Because.");
  });

  it("has no draft without an answer", function () {
    const thread = new CreateThread().run({ turns: [] });

    assert.strictEqual(builder.build(thread), undefined);
  });

  it("has no draft for a blank answer", function () {
    const thread = new CreateThread().run({
      turns: [
        { role: "user", text: "Why?" },
        { role: "assistant", text: "   " },
      ],
    });

    assert.strictEqual(builder.build(thread), undefined);
  });
});
