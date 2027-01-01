import assert from "node:assert";
import { describe, it } from "node:test";
import RequestFormatter from "../../src/ui/RequestFormatter";

describe("RequestFormatter", function () {
  const formatter = new RequestFormatter();
  const url = "http://127.0.0.1:8787/v1/questions";

  it("shows the URL, the headers and the indented body", function () {
    const text = formatter.format({ method: "POST", url, headers: { "Content-Type": "application/json" }, body: '{"question":"Why?"}' });

    assert.strictEqual(text, `POST ${url}\nContent-Type: application/json\n\n{\n  "question": "Why?"\n}`);
  });

  it("names the secret's header without its value", function () {
    const text = formatter.format({ method: "POST", url, headers: { "x-forgejo-ask-secret": "s3cret" }, body: "{}" });

    assert.strictEqual(text, `POST ${url}\nx-forgejo-ask-secret: (hidden)\n\n{}`);
  });

  it("hides the secret however its header is spelled", function () {
    const text = formatter.format({ method: "POST", url, headers: { "X-Forgejo-Ask-Secret": "s3cret" }, body: "{}" });

    assert.doesNotMatch(text, /s3cret/);
  });

  it("shows a request without a body", function () {
    const text = formatter.format({ method: "DELETE", url, headers: {} });

    assert.strictEqual(text, `DELETE ${url}`);
  });
});
