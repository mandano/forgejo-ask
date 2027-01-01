import assert from "node:assert";
import { describe, it } from "node:test";
import CorsHeaders from "../../src/http/CorsHeaders";

describe("CorsHeaders", function () {
  const cors = new CorsHeaders(["http://localhost:3000", "https://codeberg.org"]);

  it("allows the Forgejo origin", function () {
    const headers = cors.for("http://localhost:3000");

    assert.strictEqual(headers["Access-Control-Allow-Origin"], "http://localhost:3000");
  });

  it("allows the secret header", function () {
    const headers = cors.for("http://localhost:3000");

    assert.match(headers["Access-Control-Allow-Headers"] ?? "", /x-forgejo-ask-secret/);
  });

  it("allows GET for the capabilities", function () {
    const headers = cors.for("http://localhost:3000");

    assert.strictEqual(headers["Access-Control-Allow-Methods"], "GET, POST, DELETE, OPTIONS");
  });

  it("sends nothing for another origin", function () {
    const headers = cors.for("http://evil.example");

    assert.deepStrictEqual(headers, {});
  });

  it("sends nothing without an origin", function () {
    const headers = cors.for(undefined);

    assert.deepStrictEqual(headers, {});
  });

  it("names a second allowed origin back to it", function () {
    const headers = cors.for("https://codeberg.org");

    assert.strictEqual(headers["Access-Control-Allow-Origin"], "https://codeberg.org");
  });
});
