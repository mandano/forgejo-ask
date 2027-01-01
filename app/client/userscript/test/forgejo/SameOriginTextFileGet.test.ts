import assert from "node:assert";
import { describe, it } from "node:test";
import SameOriginTextFileGet from "../../src/forgejo/SameOriginTextFileGet";

describe("SameOriginTextFileGet", function () {
  function answering(body: string, headers: Record<string, string>, status = 200): SameOriginTextFileGet {
    return new SameOriginTextFileGet(async () => new Response(body, { status, headers }));
  }

  it("returns the text of a text file", async function () {
    const get = answering("const a = 1;\n", { "Content-Type": "text/plain; charset=utf-8" });

    assert.strictEqual(await get.getTextFile("/a", 100), "const a = 1;\n");
  });

  it("sends the session cookie", async function () {
    const seen: (RequestInit | undefined)[] = [];
    const get = new SameOriginTextFileGet(async (_url, init) => {
      seen.push(init);
      return new Response("", { headers: { "Content-Type": "text/plain" } });
    });

    await get.getTextFile("/a", 100);

    assert.deepStrictEqual(seen, [{ credentials: "same-origin" }]);
  });

  it("refuses a binary file", async function () {
    const get = answering("\u0000\u0001", { "Content-Type": "application/octet-stream" });

    assert.strictEqual(await get.getTextFile("/a", 100), undefined);
  });

  it("refuses an image", async function () {
    const get = answering("png", { "Content-Type": "image/png" });

    assert.strictEqual(await get.getTextFile("/a", 100), undefined);
  });

  it("refuses a file whose announced length is over the limit", async function () {
    const get = answering("short", { "Content-Type": "text/plain", "Content-Length": "101" });

    assert.strictEqual(await get.getTextFile("/a", 100), undefined);
  });

  it("refuses a file without a length that turns out over the limit", async function () {
    const get = answering("x".repeat(101), { "Content-Type": "text/plain" });

    assert.strictEqual(await get.getTextFile("/a", 100), undefined);
  });

  it("rejects a 404", async function () {
    const get = answering("", { "Content-Type": "text/plain" }, 404);

    await assert.rejects(get.getTextFile("/a", 100), /answered 404/);
  });
});
