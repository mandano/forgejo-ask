import assert from "node:assert";
import { describe, it } from "node:test";
import CacheClearResultGuard from "../../src/backend/CacheClearResultGuard";
import RepoCacheClient from "../../src/backend/RepoCacheClient";
import CreateSettingsStore from "../settings/CreateSettingsStore";
import StreamingTransport from "./StreamingTransport";

describe("RepoCacheClient", function () {
  const reply = { deleted: 1, inUse: 0 };

  function client(transport: StreamingTransport, secret = "s3cret"): RepoCacheClient {
    const settings = new CreateSettingsStore().run(secret);
    return new RepoCacheClient(settings, transport, new CacheClearResultGuard(), "https://git.example.org");
  }

  it("sends DELETE on the repository's cache path with the secret", async function () {
    const transport = new StreamingTransport(200, [JSON.stringify(reply)]);

    await client(transport).clear("spike/demo");

    const sent = transport.requests[0];
    if (sent === undefined) {
      assert.fail("a request should have been sent");
    }
    assert.deepStrictEqual(
      [sent.method, sent.url, sent.headers["x-forgejo-ask-secret"], sent.body],
      ["DELETE", "http://127.0.0.1:8787/v1/repos/spike/demo/cache?origin=https%3A%2F%2Fgit.example.org", "s3cret", undefined],
    );
  });

  it("returns the checked reply", async function () {
    const transport = new StreamingTransport(200, ['{"deleted":0,', '"inUse":1}']);

    const result = await client(transport).clear("spike/demo");

    assert.deepStrictEqual(result, { deleted: 0, inUse: 1 });
  });

  it("tells that the secret was rejected for status 401", async function () {
    const result = await client(new StreamingTransport(401, ["{}"])).clear("spike/demo");

    assert.strictEqual(result, "secret-rejected");
  });

  it("tells of an error for another error status", async function () {
    const result = await client(new StreamingTransport(500, ["{}"])).clear("spike/demo");

    assert.strictEqual(result, "error");
  });

  it("tells of an error for a body that isn't JSON", async function () {
    const result = await client(new StreamingTransport(200, ["<html>"])).clear("spike/demo");

    assert.strictEqual(result, "error");
  });

  it("tells when the backend can't be reached", async function () {
    const result = await client(new StreamingTransport(undefined)).clear("spike/demo");

    assert.strictEqual(result, "unreachable");
  });

  it("sends nothing without a secret", async function () {
    const transport = new StreamingTransport(200, [JSON.stringify(reply)]);

    const result = await client(transport, "").clear("spike/demo");

    assert.deepStrictEqual([result, transport.requests.length], ["secret-missing", 0]);
  });
});
