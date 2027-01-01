import assert from "node:assert";
import { describe, it } from "node:test";
import DiffSourceContext from "../../src/context/DiffSourceContext";
import type CommitLocationDto from "../../src/forgejo/CommitLocationDto";
import type PrLocationDto from "../../src/forgejo/PrLocationDto";
import CommitContextLoader from "../../src/request/CommitContextLoader";
import PrContextLoader from "../../src/request/PrContextLoader";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import CreateCommitPage from "../forgejo/CreateCommitPage";
import CreateButtonPreferences from "../settings/CreateButtonPreferences";
import CreateAppRuntime from "./CreateAppRuntime";

describe("DiffSourceContext", function () {
  const runtime = new CreateAppRuntime().run();
  const pr: PrLocationDto = { kind: "pr", owner: "spike", repo: "demo", number: 1 };
  const commit: CommitLocationDto = { kind: "commit", owner: "spike", repo: "p11", sha: CreateCommitPage.SHA };
  const buttons = new CreateButtonPreferences().run();

  it("loads a PR's diff and conversation page", function () {
    const context = new DiffSourceContext(runtime, pr, buttons);

    assert.ok(context.diff instanceof PrContextLoader);
  });

  it("loads a commit's diff", function () {
    const document = new CreateCommitPage().run();
    const commitRuntime = new CreateAppRuntime().run({ document });
    const context = new DiffSourceContext(commitRuntime, commit, buttons);

    assert.ok(context.diff instanceof CommitContextLoader);
  });

  it("puts only line buttons on the diff by default", function () {
    const context = new DiffSourceContext(runtime, pr, buttons);

    assert.ok(context.layout === ButtonLayouts.DIFF_LINES_ONLY);
  });

  it("puts file buttons on the diff too when they are ticked", function () {
    const withFiles = new CreateButtonPreferences().run({ file: true });
    const context = new DiffSourceContext(runtime, pr, withFiles);

    assert.ok(context.layout === ButtonLayouts.DIFF);
  });

  it("shares one diff", function () {
    const context = new DiffSourceContext(runtime, pr, buttons);

    assert.ok(context.diff === context.diff);
  });

  it("shares one file finder", function () {
    const context = new DiffSourceContext(runtime, pr, buttons);

    assert.ok(context.fileFinder === context.fileFinder);
  });

  it("shares one line source", function () {
    const context = new DiffSourceContext(runtime, pr, buttons);

    assert.ok(context.lineSource === context.lineSource);
  });

  it("shares one request source", function () {
    const context = new DiffSourceContext(runtime, pr, buttons);

    assert.ok(context.requests === context.requests);
  });

  it("shares one row reader", function () {
    const context = new DiffSourceContext(runtime, pr, buttons);

    assert.ok(context.reader === context.reader);
  });

  it("puts the line buttons at the end when that is ticked", function () {
    const atEnd = new CreateButtonPreferences().run({ atEnd: true });
    const context = new DiffSourceContext(runtime, pr, atEnd);

    assert.deepStrictEqual(context.layout, { ...ButtonLayouts.DIFF_LINES_ONLY, lineButtonsAtEnd: true });
  });
});
