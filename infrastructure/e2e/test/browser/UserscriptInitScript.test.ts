import assert from "node:assert";
import { describe, it } from "node:test";
import MatchPattern from "../../src/browser/MatchPattern";
import UserscriptHeader from "../../src/browser/UserscriptHeader";
import UserscriptInitScript from "../../src/browser/UserscriptInitScript";
import CreateUserscript from "./CreateUserscript";
import RunInitScript from "./RunInitScript";

describe("UserscriptInitScript", function () {
  const initScript = new UserscriptInitScript(new UserscriptHeader(), new MatchPattern());
  const userscript = new CreateUserscript().run(["http://127.0.0.1:3100/*/*/pulls/*/files*"], "ran = true;");
  const runInitScript = new RunInitScript();

  it("runs the userscript on a page its @match lines match", function () {
    const source = initScript.source(userscript);

    const result = runInitScript.run(source, "http://127.0.0.1:3100/e2e/demo/pulls/1/files");

    assert.strictEqual(result.ran, true);
  });

  it("doesn't run the userscript on a page no @match line matches", function () {
    const source = initScript.source(userscript);

    const result = runInitScript.run(source, "http://127.0.0.1:3100/e2e/demo/pulls/1");

    assert.strictEqual(result.ran, false);
  });

  it("waits for DOMContentLoaded before running the userscript", function () {
    const source = initScript.source(userscript);

    const result = runInitScript.run(source, "http://127.0.0.1:3100/e2e/demo/pulls/1/files");

    assert.strictEqual(result.listeners, 1);
  });
});
