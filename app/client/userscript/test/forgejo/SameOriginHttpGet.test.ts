import assert from "node:assert";
import { describe, it } from "node:test";
import SameOriginHttpGet from "../../src/forgejo/SameOriginHttpGet";

describe("SameOriginHttpGet", function () {
  it("returns the body of a 200 response", async function () {
    const get = new SameOriginHttpGet(async () => new Response("diff text"));

    assert.strictEqual(await get.getText("/a"), "diff text");
  });

  it("sends the session cookie", async function () {
    const seen: (RequestInit | undefined)[] = [];
    const get = new SameOriginHttpGet(async (_url, init) => {
      seen.push(init);
      return new Response("");
    });

    await get.getText("/a");

    assert.deepStrictEqual(seen, [{ credentials: "same-origin" }]);
  });

  it("rejects a 404", async function () {
    const get = new SameOriginHttpGet(async () => new Response("", { status: 404 }));

    await assert.rejects(get.getText("/a"), /answered 404/);
  });
});
