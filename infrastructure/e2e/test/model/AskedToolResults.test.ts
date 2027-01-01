import assert from "node:assert";
import { describe, it } from "node:test";
import AskedToolResults from "../../src/model/AskedToolResults";
import CreateRecordedRequest from "./CreateRecordedRequest";

describe("AskedToolResults", function () {
  const create = new CreateRecordedRequest();
  const result = { type: "tool_result", tool_use_id: "toolu_fake_0", content: "const trimmed" };

  it("finds the results sent back for the question", function () {
    const asked = create.run([{ role: "user", content: "Why trim?" }]);
    const answered = create.run([{ role: "user", content: "Why trim?" }, { role: "user", content: [result] }]);

    const found = new AskedToolResults().find([asked, answered], "Why trim?");

    assert.deepStrictEqual(found, [JSON.stringify(result)]);
  });

  it("ignores the results of another question", function () {
    const other = create.run([{ role: "user", content: "What is this?" }, { role: "user", content: [result] }]);

    const found = new AskedToolResults().find([other], "Why trim?");

    assert.deepStrictEqual(found, []);
  });

  it("finds nothing in a body without messages", function () {
    const found = new AskedToolResults().find([{ method: "POST", url: "/v1/messages", headers: {}, body: "not json" }], "Why trim?");

    assert.deepStrictEqual(found, []);
  });
});
