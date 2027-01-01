import assert from "node:assert";
import { describe, it } from "node:test";
import type CommitTargetDto from "@forgejo-ask/shared/CommitTargetDto";
import CommitContextFormatter from "../../src/ask/CommitContextFormatter";
import DiffContextFormatter from "../../src/ask/DiffContextFormatter";
import CreateAskRequest from "./CreateAskRequest";

describe("CommitContextFormatter", function () {
  const formatter = new CommitContextFormatter(new DiffContextFormatter());
  const createRequest = new CreateAskRequest();
  const sha = "a".repeat(40);
  const target: CommitTargetDto = { kind: "commit", sha, title: "Refactor math helpers", message: "Splits add and sub." };

  it("starts with the commit's sha", function () {
    const request = createRequest.run({ target });

    assert.match(formatter.context(request, target), new RegExp(`^<commit>${sha}</commit>\n`));
  });

  it("includes the commit title", function () {
    const request = createRequest.run({ target });

    assert.match(formatter.context(request, target), /<commit_title>Refactor math helpers<\/commit_title>/);
  });

  it("includes the commit message", function () {
    const request = createRequest.run({ target });

    assert.match(formatter.context(request, target), /<commit_message>\nSplits add and sub.\n<\/commit_message>/);
  });

  it("includes the diff", function () {
    const request = createRequest.run({ target });

    assert.match(formatter.context(request, target), /<diff>\ndiff --git a\/src\/Greeter.ts b\/src\/Greeter.ts\n<\/diff>$/);
  });

  it("describes a question without a file as about the whole commit", function () {
    const request = createRequest.run({ target, filePath: undefined, line: undefined });

    assert.strictEqual(formatter.targetTags(request), "<target>the whole commit</target>");
  });

  it("notes a commit diff cut down to the file", function () {
    const request = createRequest.run({ target, diffTrimmed: true });

    assert.match(formatter.context(request, target), /<diff note="The commit's diff was too large; only the diff of this file is included.">/);
  });

  it("notes a commit diff cut down to the files that fit", function () {
    const request = createRequest.run({ target, filePath: undefined, line: undefined, hunk: "", diffTrimmed: true });

    assert.match(formatter.context(request, target), /<diff note="The commit's diff was too large; only the files that fit are included, in diff order.">/);
  });
});
