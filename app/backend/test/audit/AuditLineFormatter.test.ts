import assert from "node:assert";
import { describe, it } from "node:test";
import AuditLineFormatter from "../../src/audit/AuditLineFormatter";
import CreateAskRequest from "../ask/CreateAskRequest";

describe("AuditLineFormatter", function () {
  const SHA = "0123456789abcdef0123456789abcdef01234567";
  const createRequest = new CreateAskRequest();
  const lines = new AuditLineFormatter();

  it("names the target of a PR line question", function () {
    const request = createRequest.run({ repo: "http://localhost:3000/demo/app", model: "opus" });

    const line = lines.target(request, "checkout");

    assert.strictEqual(line, 'mode checkout, model opus, repo "http://localhost:3000/demo/app", PR 1, file "src/Greeter.ts", line 3 (right)');
  });

  it("names only the PR for a question about the whole PR", function () {
    const request = createRequest.run({ repo: "http://localhost:3000/demo/app", model: "opus", filePath: undefined, line: undefined });

    const line = lines.target(request, "diff");

    assert.strictEqual(line, 'mode diff, model opus, repo "http://localhost:3000/demo/app", PR 1');
  });

  it("names a commit by its sha", function () {
    const target = createRequest.commitTarget(SHA);
    const request = createRequest.run({ repo: "http://localhost:3000/demo/app", model: "opus", target, filePath: undefined, line: undefined });

    const line = lines.target(request, "diff");

    assert.strictEqual(line, `mode diff, model opus, repo "http://localhost:3000/demo/app", commit ${SHA}`);
  });

  it("names a file view by its ref and sha", function () {
    const target = createRequest.fileTarget(SHA);
    const request = createRequest.run({ repo: "http://localhost:3000/demo/app", model: "opus", target, line: undefined });

    const line = lines.target(request, "diff");

    assert.strictEqual(line, `mode diff, model opus, repo "http://localhost:3000/demo/app", branch "feat/x" at ${SHA}, file "src/Greeter.ts"`);
  });

  it("keeps a line break in a file name inside the line", function () {
    const request = createRequest.run({ filePath: "a\nb.ts" });

    const line = lines.target(request, "diff");

    assert.doesNotMatch(line, /\n/);
  });

  it("counts the characters of each part", function () {
    const request = createRequest.run({
      question: "12345",
      target: { kind: "pr", pr: 1, title: "123", description: "1234" },
      hunk: "12",
      diff: "123456",
      history: [{ role: "user", text: "1" }, { role: "assistant", text: "12" }],
    });

    const line = lines.sizes(request);

    assert.strictEqual(line, "characters received: question 5, history 3 in 2 turns, title and description 7, hunk 2, diff 6");
  });

  it("marks a trimmed diff", function () {
    const request = createRequest.run({ diff: "123456", diffTrimmed: true });

    const line = lines.sizes(request);

    assert.match(line, /diff 6 \(trimmed\)$/);
  });

  it("counts a commit's message", function () {
    const request = createRequest.run({ target: { kind: "commit", sha: SHA, title: "12", message: "345" } });

    const line = lines.sizes(request);

    assert.match(line, /, commit message 5, /);
  });

  it("counts a viewed file's text", function () {
    const target = { ...createRequest.fileTarget(SHA), text: { text: "1234", firstLine: 1, trimmed: true } };
    const request = createRequest.run({ target });

    const line = lines.sizes(request);

    assert.match(line, /, file text 4 \(trimmed\), /);
  });

  it("counts no text for a file view that sent none", function () {
    const request = createRequest.run({ target: createRequest.fileTarget(SHA) });

    const line = lines.sizes(request);

    assert.match(line, /, file text 0, /);
  });

  it("shows an allowed search with its folder", function () {
    const line = lines.toolCall({ name: "Grep", target: "Greeter", within: "src" });

    assert.strictEqual(line, 'allowed Grep "Greeter" in "src"');
  });

  it("shows a denied read", function () {
    const line = lines.toolCall({ name: "Read", target: "../.env", denied: true });

    assert.strictEqual(line, 'denied Read "../.env"');
  });
});
