import assert from "node:assert";
import { describe, it } from "node:test";
import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import DiffContextFormatter from "../../src/ask/DiffContextFormatter";
import PrContextFormatter from "../../src/ask/PrContextFormatter";
import CreateAskRequest from "./CreateAskRequest";

describe("PrContextFormatter", function () {
  const formatter = new PrContextFormatter(new DiffContextFormatter());
  const createRequest = new CreateAskRequest();
  const target: PrTargetDto = { kind: "pr", pr: 1, title: "Configurable greeting", description: "Makes the greeting configurable." };

  it("starts with the PR title", function () {
    const request = createRequest.run();

    assert.match(formatter.context(request, target), /^<pr_title>Configurable greeting<\/pr_title>\n/);
  });

  it("includes the PR description", function () {
    const request = createRequest.run();

    assert.match(formatter.context(request, target), /<pr_description>\nMakes the greeting configurable.\n<\/pr_description>/);
  });

  it("names the file of a file question", function () {
    const request = createRequest.run({ line: undefined });

    assert.strictEqual(formatter.targetTags(request), "<file>src/Greeter.ts</file>\n<target>the whole file</target>");
  });

  it("names no file for a PR question", function () {
    const request = createRequest.run({ filePath: undefined, line: undefined });

    assert.strictEqual(formatter.targetTags(request), "<target>the whole pull request</target>");
  });

  it("notes a diff cut down to the file", function () {
    const request = createRequest.run({ diffTrimmed: true });

    assert.match(formatter.context(request, target), /<diff note="The PR diff was too large; only the diff of this file is included.">/);
  });

  it("notes a PR diff cut down to the files that fit", function () {
    const request = createRequest.run({ filePath: undefined, line: undefined, hunk: "", diffTrimmed: true });

    assert.match(formatter.context(request, target), /<diff note="The PR diff was too large; only the files that fit are included, in diff order.">/);
  });

  it("includes the hunk", function () {
    const request = createRequest.run();

    assert.match(formatter.context(request, target), /<hunk>\n@@ -1,2 \+1,3 @@/);
  });
});
