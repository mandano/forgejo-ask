import assert from "node:assert";
import { describe, it } from "node:test";
import DiffContextFormatter from "../../src/ask/DiffContextFormatter";
import CreateAskRequest from "./CreateAskRequest";

describe("DiffContextFormatter", function () {
  const formatter = new DiffContextFormatter();
  const createRequest = new CreateAskRequest();
  const whole = "the whole commit";

  it("describes a new-side line", function () {
    const request = createRequest.run();

    assert.strictEqual(formatter.target(request, whole), "line 3 of the new version of the file");
  });

  it("describes an old-side line", function () {
    const request = createRequest.run({ line: { side: "left", number: 2 } });

    assert.strictEqual(formatter.target(request, whole), "line 2 of the old version of the file");
  });

  it("describes a file question", function () {
    const request = createRequest.run({ line: undefined });

    assert.strictEqual(formatter.target(request, whole), "the whole file");
  });

  it("describes a question without a file with the given words", function () {
    const request = createRequest.run({ filePath: undefined, line: undefined });

    assert.strictEqual(formatter.target(request, whole), "the whole commit");
  });

  it("names the file and the target", function () {
    const request = createRequest.run();

    assert.strictEqual(formatter.targetTags(request, whole), "<file>src/Greeter.ts</file>\n<target>line 3 of the new version of the file</target>");
  });

  it("leaves out an empty hunk", function () {
    const request = createRequest.run({ hunk: "" });

    const parts = formatter.hunkAndDiff(request, "file note", "whole note");

    assert.deepStrictEqual(parts, ["<diff>\ndiff --git a/src/Greeter.ts b/src/Greeter.ts\n</diff>"]);
  });

  it("puts the hunk before the diff", function () {
    const request = createRequest.run();

    const parts = formatter.hunkAndDiff(request, "file note", "whole note");

    assert.match(parts.join("\n"), /^<hunk>\n[\s\S]*<\/hunk>\n<diff>/);
  });

  it("notes a diff cut to the file with the file note", function () {
    const request = createRequest.run({ hunk: "", diffTrimmed: true });

    const parts = formatter.hunkAndDiff(request, "file note", "whole note");

    assert.match(parts.join("\n"), /<diff note="file note">/);
  });

  it("notes a diff cut to the files that fit with the whole note", function () {
    const request = createRequest.run({ filePath: undefined, line: undefined, hunk: "", diffTrimmed: true });

    const parts = formatter.hunkAndDiff(request, "file note", "whole note");

    assert.match(parts.join("\n"), /<diff note="whole note">/);
  });
});
