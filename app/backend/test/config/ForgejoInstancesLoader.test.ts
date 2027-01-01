import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoInstancesLoader from "../../src/config/ForgejoInstancesLoader";
import type ForgejoInstanceDto from "../../src/forgejo/ForgejoInstanceDto";

describe("ForgejoInstancesLoader", function () {
  const own = "http://localhost:3000";
  const codeberg = "https://codeberg.org";
  const both = `${own}, ${codeberg}/`;

  function load(origins: string | undefined, url?: string, token?: string): readonly ForgejoInstanceDto[] {
    const env = { FORGEJO_ASK_ALLOWED_ORIGIN: origins, FORGEJO_ASK_FORGEJO_URL: url, FORGEJO_ASK_FORGEJO_TOKEN: token };
    return new ForgejoInstancesLoader(env).load().all;
  }

  it("clones from the origin and has no token by default", function () {
    assert.deepStrictEqual(load(own), [{ origin: own, url: own }]);
  });

  it("reads several origins in their order", function () {
    assert.deepStrictEqual(load(both).map((instance) => instance.origin), [own, codeberg]);
  });

  it("lists a repeated origin once", function () {
    assert.strictEqual(load(`${own},${own}/`).length, 1);
  });

  it("requires an origin", function () {
    assert.throws(() => load(" , "), /FORGEJO_ASK_ALLOWED_ORIGIN must be set/);
  });

  it("rejects an origin that is not http", function () {
    assert.throws(() => load("localhost:3000"), /FORGEJO_ASK_ALLOWED_ORIGIN must hold http/);
  });

  it("keeps a path prefix of the Forgejo URL without trailing slash", function () {
    assert.strictEqual(load(own, "https://git.example.org/forgejo/")[0]?.url, "https://git.example.org/forgejo");
  });

  it("rejects a Forgejo URL that is not http", function () {
    assert.throws(() => load(own, "file:///srv/git"), /FORGEJO_ASK_FORGEJO_URL/);
  });

  it("gives a plain token to the only origin", function () {
    assert.strictEqual(load(own, undefined, "abc123")[0]?.token, "abc123");
  });

  it("gives each origin its own URL", function () {
    const urls = load(both, `${codeberg}=http://127.0.0.1:9000`).map((instance) => instance.url);

    assert.deepStrictEqual(urls, [own, "http://127.0.0.1:9000"]);
  });

  it("gives each origin its own token", function () {
    const tokens = load(both, undefined, `${codeberg}=bbb, ${own}=aaa`).map((instance) => instance.token);

    assert.deepStrictEqual(tokens, ["aaa", "bbb"]);
  });

  it("leaves an origin without a token without one", function () {
    const tokens = load(both, undefined, `${own}=aaa`).map((instance) => instance.token);

    assert.deepStrictEqual(tokens, ["aaa", undefined]);
  });

  it("refuses a plain token with several origins", function () {
    assert.throws(() => load(both, undefined, "abc123"), /FORGEJO_ASK_FORGEJO_TOKEN must list origin=value pairs/);
  });

  it("never quotes a token in its error", function () {
    assert.throws(() => load(both, undefined, "abc123"), function (error: unknown) {
      return error instanceof Error && !error.message.includes("abc123");
    });
  });

  it("refuses a value for an origin that isn't allowed", function () {
    assert.throws(() => load(own, undefined, `${codeberg}=bbb`), /names https:\/\/codeberg.org, which FORGEJO_ASK_ALLOWED_ORIGIN doesn't list/);
  });

  it("refuses two values for one origin", function () {
    assert.throws(() => load(both, undefined, `${own}=aaa,${own}=bbb`), /twice/);
  });

  it("refuses an origin without a value", function () {
    assert.throws(() => load(both, undefined, `${own}=`), /origin=value pairs/);
  });
});
