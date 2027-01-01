import assert from "node:assert";
import { describe, it } from "node:test";
import ModelBaseUrlPolicy from "../../src/models/ModelBaseUrlPolicy";

describe("ModelBaseUrlPolicy", function () {
  it("keeps an http URL without its trailing slash", function () {
    const url = new ModelBaseUrlPolicy().check("http://localhost:11434/v1/", "entry 1");

    assert.strictEqual(url, "http://localhost:11434/v1");
  });

  it("keeps an https URL", function () {
    const url = new ModelBaseUrlPolicy().check("https://api.mistral.ai/v1", "entry 1");

    assert.strictEqual(url, "https://api.mistral.ai/v1");
  });

  it("rejects a URL that is not http(s)", function () {
    assert.throws(function () {
      new ModelBaseUrlPolicy().check("file:///tmp/socket", "entry 1");
    }, /entry 1: baseUrl must be an http\(s\) URL/);
  });

  it("rejects text that is no URL", function () {
    assert.throws(function () {
      new ModelBaseUrlPolicy().check("localhost:11434", "entry 1");
    }, /baseUrl must be an http\(s\) URL/);
  });

  it("rejects credentials in the URL", function () {
    assert.throws(function () {
      new ModelBaseUrlPolicy().check("https://user:sk-secret@api.example.org/v1", "entry 1");
    }, /baseUrl must not contain credentials/);
  });

  it("rejects a query, which could carry a key", function () {
    assert.throws(function () {
      new ModelBaseUrlPolicy().check("https://api.example.org/v1?key=sk-secret", "entry 1");
    }, /baseUrl must not contain credentials, a query/);
  });

  it("does not quote the URL in its error", function () {
    assert.throws(function () {
      new ModelBaseUrlPolicy().check("https://user:sk-secret@api.example.org/v1", "entry 1");
    }, function (error: unknown): boolean {
      return error instanceof Error && !error.message.includes("sk-secret");
    });
  });
});
