import assert from "node:assert";
import { describe, it } from "node:test";
import CreateAskBody from "./CreateAskBody";
import CreateAskRequestValidator from "./CreateAskRequestValidator";

describe("AskRequestValidator", function () {
  const createValidator = new CreateAskRequestValidator();
  const validator = createValidator.run();
  const createBody = new CreateAskBody();

  function errorFor(overrides: Record<string, unknown>): string {
    const body = createBody.run(overrides);
    const result = validator.validate(body);
    if (result.valid) {
      assert.fail("body should be invalid");
    }
    return result.error;
  }

  it("accepts a valid body", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.question, "Why is this needed?");
  });

  it("keeps the line anchor", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.deepStrictEqual(result.request.line, { side: "right", number: 3 });
  });

  it("maps a null line to undefined", function () {
    const body = createBody.run({ line: null });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.line, undefined);
  });

  it("accepts a PR question without filePath and line", function () {
    const body = createBody.run({ filePath: undefined, line: undefined, hunk: "" });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.filePath, undefined);
  });

  it("maps a null filePath to undefined", function () {
    const body = createBody.run({ filePath: null, line: null });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.filePath, undefined);
  });

  it("rejects an empty filePath", function () {
    assert.match(errorFor({ filePath: "" }), /filePath must be a non-empty string/);
  });

  it("rejects a line without filePath", function () {
    assert.match(errorFor({ filePath: undefined }), /line needs a filePath/);
  });

  it("rejects a non-object body", function () {
    const result = validator.validate("text");

    assert.deepStrictEqual(result, { valid: false, error: "body must be a JSON object" });
  });

  it("rejects an empty question", function () {
    assert.match(errorFor({ question: "  " }), /question/);
  });

  it("rejects a missing diff", function () {
    assert.match(errorFor({ diff: undefined }), /diff must be a string/);
  });

  it("rejects an unknown side", function () {
    assert.match(errorFor({ line: { side: "middle", number: 1 } }), /line.side/);
  });

  it("rejects a fractional line number", function () {
    assert.match(errorFor({ line: { side: "left", number: 1.5 } }), /line.number/);
  });

  it("rejects a non-boolean diffTrimmed", function () {
    assert.match(errorFor({ diffTrimmed: "no" }), /diffTrimmed/);
  });

  it("rejects history that starts with assistant", function () {
    const history = [
      { role: "assistant", text: "a" },
      { role: "user", text: "b" },
    ];

    assert.match(errorFor({ history }), /alternate/);
  });

  it("rejects history that ends with a user turn", function () {
    assert.match(errorFor({ history: [{ role: "user", text: "a" }] }), /end with an assistant/);
  });

  it("drops unknown properties from history turns", function () {
    const history = [
      { role: "user", text: "q", extra: 1 },
      { role: "assistant", text: "a" },
    ];
    const body = createBody.run({ history });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.deepStrictEqual(result.request.history, [
      { role: "user", text: "q" },
      { role: "assistant", text: "a" },
    ]);
  });

  it("names the repo by its key", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.repo, "http://localhost:3000/spike/demo");
  });

  it("keeps a PR target", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.deepStrictEqual(result.request.target, { kind: "pr", pr: 1, title: "Configurable greeting", description: "Makes the greeting configurable." });
  });

  it("reads a body without target as a PR question", function () {
    const body = createBody.legacy();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.deepStrictEqual(result.request.target, { kind: "pr", pr: 1, title: "Configurable greeting", description: "Makes the greeting configurable." });
  });

  it("keeps a commit target", function () {
    const body = createBody.commit();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.target.kind, "commit");
  });

  it("keeps the diff of a commit question", function () {
    const body = createBody.commit();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.diff, "diff --git a/src/Greeter.ts b/src/Greeter.ts\n");
  });

  it("keeps a file target", function () {
    const body = createBody.file();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.target.kind, "file");
  });

  it("gives a file question an empty diff", function () {
    const body = createBody.file();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.deepStrictEqual([result.request.hunk, result.request.diff, result.request.diffTrimmed], ["", "", false]);
  });

  it("rejects a file question with a diff", function () {
    assert.match(errorFor(createBody.file({ diff: "diff --git a/x b/x" })), /a file target sends no diff/);
  });

  it("rejects a file question without a file", function () {
    assert.match(errorFor(createBody.file({ filePath: undefined, line: undefined })), /filePath is required for a file target/);
  });

  it("rejects an unknown target kind", function () {
    assert.match(errorFor({ target: { kind: "folder" } }), /target.kind must be one of pr, commit, file/);
  });

  it("rejects a repo path outside owner/name", function () {
    assert.match(errorFor({ repo: "../etc" }), /repo/);
  });

  it("rejects a pr number of zero", function () {
    assert.match(errorFor({ target: { kind: "pr", pr: 0, title: "", description: "" } }), /target.pr must be a positive integer/);
  });

  it("rejects a legacy body with a pr number of zero", function () {
    assert.match(errorFor(createBody.legacy({ pr: 0 })), /pr must be a positive integer/);
  });

  it("rejects a session id in the body", function () {
    assert.match(errorFor({ sessionId: "0f8fad5b-d9cb-469f-a165-70867728950e" }), /sessionId belongs in the path/);
  });

  it("accepts a null session id in the body", function () {
    const body = createBody.run({ sessionId: null });

    const result = validator.validate(body);

    assert.strictEqual(result.valid, true);
  });

  it("keeps an allowed mode", function () {
    const body = createBody.run({ mode: "diff" });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.mode, "diff");
  });

  it("leaves a missing mode to the backend default", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.mode, undefined);
  });

  it("maps a null mode to undefined", function () {
    const body = createBody.run({ mode: null });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.mode, undefined);
  });

  it("rejects an unknown mode", function () {
    assert.match(errorFor({ mode: "agent" }), /mode must be one of diff, checkout/);
  });

  it("rejects a mode the backend does not allow", function () {
    const diffOnly = createValidator.run(["diff"]);
    const body = createBody.run({ mode: "checkout" });

    const result = diffOnly.validate(body);

    assert.deepStrictEqual(result, { valid: false, error: "mode checkout is not enabled on this backend (FORGEJO_ASK_MODES)" });
  });

  it("keeps a local clone id", function () {
    const body = createBody.run({ localRepoId: "0123456789abcdef0123456789abcdef" });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.localRepoId, "0123456789abcdef0123456789abcdef");
  });

  it("leaves a missing local clone id undefined", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.localRepoId, undefined);
  });

  it("maps a null local clone id to undefined", function () {
    const body = createBody.run({ localRepoId: null });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.localRepoId, undefined);
  });

  it("rejects a local path as the local clone id", function () {
    assert.match(errorFor({ localRepoId: "/home/me/demo" }), /localRepoId must be an id from GET \/v1\/repos\/\{owner\}\/\{name\}\/capabilities/);
  });

  it("rejects a local clone id that is not a string", function () {
    assert.match(errorFor({ localRepoId: 7 }), /localRepoId/);
  });

  it("keeps the choice to keep the repository clone", function () {
    const body = createBody.run({ keepRepoCache: true });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.keepRepoCache, true);
  });

  it("leaves a missing keep choice undefined", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.keepRepoCache, undefined);
  });

  it("maps a null keep choice to undefined", function () {
    const body = createBody.run({ keepRepoCache: null });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.keepRepoCache, undefined);
  });

  it("rejects a keep choice that is not a boolean", function () {
    assert.match(errorFor({ keepRepoCache: "yes" }), /keepRepoCache must be a boolean/);
  });

  it("keeps a listed model", function () {
    const body = createBody.run({ mode: "diff", model: CreateAskRequestValidator.LOCAL_MODEL });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.model, CreateAskRequestValidator.LOCAL_MODEL);
  });

  it("fills in the default model when none is named", function () {
    const body = createBody.run();

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.model, CreateAskRequestValidator.DEFAULT_MODEL);
  });

  it("fills in the default model for a null model", function () {
    const body = createBody.run({ model: null });

    const result = validator.validate(body);

    if (!result.valid) {
      assert.fail(result.error);
    }
    assert.strictEqual(result.request.model, CreateAskRequestValidator.DEFAULT_MODEL);
  });

  it("rejects a model the backend doesn't list", function () {
    assert.match(errorFor({ model: "gpt-5" }), /model must be the id of a model from GET \/v1\/repos\/\{owner\}\/\{name\}\/capabilities/);
  });

  it("rejects a model that is not a string", function () {
    assert.match(errorFor({ model: 7 }), /model must be the id of a model/);
  });

  it("rejects a model that can't answer in the requested mode", function () {
    const error = errorFor({ mode: "checkout", model: CreateAskRequestValidator.LOCAL_MODEL });

    assert.strictEqual(error, "model local can't answer in mode checkout; pick a model whose modes list it");
  });

  it("rejects a model that can't answer in the backend's default mode", function () {
    assert.match(errorFor({ model: CreateAskRequestValidator.LOCAL_MODEL }), /model local can't answer in mode checkout/);
  });
});
