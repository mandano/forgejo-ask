import assert from "node:assert";
import { describe, it } from "node:test";
import CreateAskRequest from "./CreateAskRequest";
import CreateContextFormatter from "./CreateContextFormatter";

describe("ContextFormatter", function () {
  const formatter = new CreateContextFormatter().run();
  const createRequest = new CreateAskRequest();
  const sha = "c".repeat(40);

  it("writes a PR question's context as a PR", function () {
    const request = createRequest.run();

    assert.match(formatter.context(request), /^<pr_title>/);
  });

  it("writes a commit question's context as a commit", function () {
    const request = createRequest.run({ target: { kind: "commit", sha, title: "t", message: "m" } });

    assert.match(formatter.context(request), /^<commit>/);
  });

  it("writes a file question's context as a file view", function () {
    const request = createRequest.run({ target: { kind: "file", refKind: "tag", ref: "v1.0", sha }, hunk: "", diff: "" });

    assert.match(formatter.context(request), /^<ref kind="tag">v1.0<\/ref>/);
  });

  it("names a commit question without a file as about the whole commit", function () {
    const request = createRequest.run({ target: { kind: "commit", sha, title: "t", message: "m" }, filePath: undefined, line: undefined });

    assert.strictEqual(formatter.targetTags(request), "<target>the whole commit</target>");
  });

  it("names a file question's line without a side", function () {
    const request = createRequest.run({ target: { kind: "file", refKind: "tag", ref: "v1.0", sha } });

    assert.match(formatter.targetTags(request), /<target>line 3 of the file<\/target>/);
  });
});
