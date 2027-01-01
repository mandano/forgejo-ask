import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoWriteFilter from "../../src/privacy/ForgejoWriteFilter";

describe("ForgejoWriteFilter", function () {
  const filter = new ForgejoWriteFilter("http://127.0.0.1:3100");

  it("counts a POST to Forgejo as a write", function () {
    assert.strictEqual(filter.isWrite({ method: "POST", url: "http://127.0.0.1:3100/e2e/demo/pulls/1/files/reviews/comments" }), true);
  });

  it("counts a lower-case method as the same method", function () {
    assert.strictEqual(filter.isWrite({ method: "delete", url: "http://127.0.0.1:3100/api/v1/repos/e2e/demo" }), true);
  });

  it("doesn't count a GET to Forgejo", function () {
    assert.strictEqual(filter.isWrite({ method: "GET", url: "http://127.0.0.1:3100/e2e/demo/pulls/1/files" }), false);
  });

  it("doesn't count a CORS preflight", function () {
    assert.strictEqual(filter.isWrite({ method: "OPTIONS", url: "http://127.0.0.1:3100/api/v1/repos/e2e/demo" }), false);
  });

  it("doesn't count a POST to the backend", function () {
    assert.strictEqual(filter.isWrite({ method: "POST", url: "http://127.0.0.1:8788/v1/questions" }), false);
  });
});
