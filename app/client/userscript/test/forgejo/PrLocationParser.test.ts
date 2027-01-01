import assert from "node:assert";
import { describe, it } from "node:test";
import PrLocationParser from "../../src/forgejo/PrLocationParser";

describe("PrLocationParser", function () {
  const parser = new PrLocationParser();

  it("parses the files page", function () {
    assert.deepStrictEqual(parser.parse("/spike/demo/pulls/1/files"), { kind: "pr", owner: "spike", repo: "demo", number: 1 });
  });

  it("parses a files page for one commit", function () {
    assert.deepStrictEqual(parser.parse("/spike/demo/pulls/12/files/abc123"), { kind: "pr", owner: "spike", repo: "demo", number: 12 });
  });

  it("decodes encoded names", function () {
    assert.deepStrictEqual(parser.parse("/my%20org/demo/pulls/3/files"), { kind: "pr", owner: "my org", repo: "demo", number: 3 });
  });

  it("ignores the conversation tab", function () {
    assert.strictEqual(parser.parse("/spike/demo/pulls/1"), undefined);
  });

  it("ignores a path that only starts like files", function () {
    assert.strictEqual(parser.parse("/spike/demo/pulls/1/filesx"), undefined);
  });
});
