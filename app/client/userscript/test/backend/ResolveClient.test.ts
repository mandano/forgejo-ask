import assert from "node:assert";
import { describe, it } from "node:test";
import ResolveClient from "../../src/backend/ResolveClient";
import type SettingsStore from "../../src/settings/SettingsStore";
import CreateSettingsStore from "../settings/CreateSettingsStore";
import StreamingTransport from "./StreamingTransport";

describe("ResolveClient", function () {
  function settings(secret = "s3cret"): SettingsStore {
    return new CreateSettingsStore().run(secret);
  }

  it("deletes the session's path with the secret and no body", async function () {
    const transport = new StreamingTransport(204);

    await new ResolveClient(settings(), transport).resolve("s1");

    const sent = transport.requests[0];
    if (sent === undefined) {
      assert.fail("a request should have been sent");
    }
    assert.deepStrictEqual(
      [sent.method, sent.url, sent.headers["x-forgejo-ask-secret"], sent.body],
      ["DELETE", "http://127.0.0.1:8787/v1/sessions/s1", "s3cret", undefined],
    );
  });

  it("reports a confirmed deletion", async function () {
    const deleted = await new ResolveClient(settings(), new StreamingTransport(204)).resolve("s1");

    assert.strictEqual(deleted, true);
  });

  it("reports an error status as not deleted", async function () {
    const deleted = await new ResolveClient(settings(), new StreamingTransport(500)).resolve("s1");

    assert.strictEqual(deleted, false);
  });

  it("reports an unreachable backend as not deleted", async function () {
    const deleted = await new ResolveClient(settings(), new StreamingTransport(undefined)).resolve("s1");

    assert.strictEqual(deleted, false);
  });

  it("sends nothing without a secret", async function () {
    const transport = new StreamingTransport(204);

    const deleted = await new ResolveClient(settings(""), transport).resolve("s1");

    assert.deepStrictEqual([deleted, transport.requests.length], [false, 0]);
  });
});
