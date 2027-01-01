import assert from "node:assert";
import { describe, it } from "node:test";
import type FileTargetDto from "@forgejo-ask/shared/FileTargetDto";
import FileContextFormatter from "../../src/ask/FileContextFormatter";
import CreateAskRequest from "./CreateAskRequest";

describe("FileContextFormatter", function () {
  const formatter = new FileContextFormatter();
  const createRequest = new CreateAskRequest();
  const sha = "b".repeat(40);
  const target: FileTargetDto = { kind: "file", refKind: "branch", ref: "feat/x", sha, text: { text: "a\nb\nc\n", firstLine: 1, trimmed: false } };

  function context(fileTarget: FileTargetDto, line = true): string {
    const request = createRequest.run({ target: fileTarget, line: line ? { side: "right", number: 3 } : undefined, hunk: "", diff: "" });
    return formatter.context(request, fileTarget);
  }

  it("starts with the ref and its kind", function () {
    assert.match(context(target), /^<ref kind="branch">feat\/x<\/ref>\n/);
  });

  it("names the commit the file is shown at", function () {
    assert.match(context(target), new RegExp(`<commit>${sha}</commit>`));
  });

  it("names a line of the file", function () {
    assert.match(context(target), /<file>src\/Greeter.ts<\/file>\n<target>line 3 of the file<\/target>/);
  });

  it("names the whole file", function () {
    assert.match(context(target, false), /<target>the whole file<\/target>/);
  });

  it("includes the file's text with its first line", function () {
    assert.match(context(target), /<file_content first_line="1">\na\nb\nc\n\n<\/file_content>$/);
  });

  it("notes a window of a large file with its lines", function () {
    const window: FileTargetDto = { ...target, text: { text: "x\ny\nz\n", firstLine: 40, trimmed: true } };

    assert.match(context(window), /<file_content first_line="40" note="The file was too large; only lines 40 to 42 are included.">/);
  });

  it("leaves out the content when the file wasn't sent", function () {
    const withoutText: FileTargetDto = { kind: "file", refKind: "branch", ref: "feat/x", sha };

    assert.doesNotMatch(context(withoutText), /file_content/);
  });

  it("gives a follow-up only the file and target", function () {
    const request = createRequest.run({ target, line: undefined });

    assert.strictEqual(formatter.targetTags(request), "<file>src/Greeter.ts</file>\n<target>the whole file</target>");
  });
});
