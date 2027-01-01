import assert from "node:assert";
import { describe, it } from "node:test";
import AskedRequests from "../../src/model/AskedRequests";
import CreateRecordedRequest from "./CreateRecordedRequest";

describe("AskedRequests", function () {
  const create = new CreateRecordedRequest();

  it("finds the request whose last message holds the question", function () {
    const other = create.run([{ role: "user", content: "What does this do?" }]);
    const mine = create.run([{ role: "user", content: "Context…\n\nWhy trim the name?" }]);

    const found = new AskedRequests().find([other, mine], "Why trim the name?");

    assert.strictEqual(found, mine);
  });

  it("ignores a question that only an earlier message holds", function () {
    const followUp = create.run([
      { role: "user", content: "Why trim the name?" },
      { role: "assistant", content: "Because." },
      { role: "user", content: "And the exclamation mark?" },
    ]);

    const found = new AskedRequests().find([followUp], "Why trim the name?");

    assert.strictEqual(found, undefined);
  });

  it("takes the latest of several requests asking the same", function () {
    const first = create.run([{ role: "user", content: "Why?" }]);
    const second = create.run([{ role: "user", content: "Why?" }]);

    const found = new AskedRequests().find([first, second], "Why?");

    assert.strictEqual(found, second);
  });

  it("reads the text blocks of a content list", function () {
    const request = create.run([{ role: "user", content: [{ type: "text", text: "Why " }, { type: "text", text: "trim?" }] }]);

    const found = new AskedRequests().find([request], "Why trim?");

    assert.strictEqual(found, request);
  });

  it("finds nothing in a body without messages", function () {
    const request = { method: "POST", url: "/v1/messages", headers: {}, body: "not json" };

    const found = new AskedRequests().find([request], "Why?");

    assert.strictEqual(found, undefined);
  });

  it("counts the turns a request sent", function () {
    const request = create.run([
      { role: "user", content: "Why?" },
      { role: "assistant", content: "Because." },
      { role: "user", content: "Sure?" },
    ]);

    const count = new AskedRequests().turnCount(request);

    assert.strictEqual(count, 3);
  });

  it("counts no turns for a body without messages", function () {
    const request = { method: "GET", url: "/", headers: {}, body: undefined };

    const count = new AskedRequests().turnCount(request);

    assert.strictEqual(count, 0);
  });
});
