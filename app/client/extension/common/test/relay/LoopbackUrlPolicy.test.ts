import assert from "node:assert";
import { describe, it } from "node:test";
import LoopbackUrlPolicy from "../../src/relay/LoopbackUrlPolicy";

describe("LoopbackUrlPolicy", function () {
  const policy = new LoopbackUrlPolicy();

  for (const url of ["http://127.0.0.1:8787/v1/questions", "http://localhost:8787/v1/questions", "http://127.0.0.1/"]) {
    it(`allows ${url}`, function () {
      assert.strictEqual(policy.isAllowed(url), true);
    });
  }

  for (const url of [
    "http://192.168.1.1/",
    "http://example.com/",
    "http://127.0.0.1.example.com/",
    "http://localhost.example.com/",
    "http://127.0.0.1:8787@example.com/",
    "https://127.0.0.1:8787/",
    "file:///etc/passwd",
    "/v1/questions",
    "",
  ]) {
    it(`refuses "${url}"`, function () {
      assert.strictEqual(policy.isAllowed(url), false);
    });
  }
});
