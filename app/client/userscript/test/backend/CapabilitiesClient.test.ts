import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";
import CapabilitiesClient from "../../src/backend/CapabilitiesClient";
import CapabilitiesGuard from "../../src/backend/CapabilitiesGuard";
import CreateSettingsStore from "../settings/CreateSettingsStore";
import StreamingTransport from "./StreamingTransport";

describe("CapabilitiesClient", function () {
  const guard = new CapabilitiesGuard(new AskModeGuard(), new TargetKindGuard());
  const reply = { modes: ["diff"], defaultMode: "diff", targets: ["pr", "commit"], localRepos: [], models: [] };

  function client(transport: StreamingTransport, secret = "s3cret"): CapabilitiesClient {
    const settings = new CreateSettingsStore().run(secret);
    return new CapabilitiesClient(settings, transport, guard, "https://git.example.org");
  }

  it("asks with GET on the repository's path, the page's origin and the secret", async function () {
    const transport = new StreamingTransport(200, [JSON.stringify(reply)]);

    await client(transport).load("spike/demo");

    const sent = transport.requests[0];
    if (sent === undefined) {
      assert.fail("a request should have been sent");
    }
    assert.deepStrictEqual(
      [sent.method, sent.url, sent.headers["x-forgejo-ask-secret"], sent.body],
      ["GET", "http://127.0.0.1:8787/v1/repos/spike/demo/capabilities?origin=https%3A%2F%2Fgit.example.org", "s3cret", undefined],
    );
  });

  it("returns the checked reply", async function () {
    const transport = new StreamingTransport(200, ['{"modes":["diff"],', '"defaultMode":"diff","targets":["pr","commit"],"localRepos":[]}']);

    const capabilities = await client(transport).load("spike/demo");

    assert.deepStrictEqual(capabilities, reply);
  });

  it("tells that the secret was rejected for status 401", async function () {
    const capabilities = await client(new StreamingTransport(401, ["{}"])).load("spike/demo");

    assert.strictEqual(capabilities, "secret-rejected");
  });

  it("tells of an error for another error status", async function () {
    const capabilities = await client(new StreamingTransport(500, ["{}"])).load("spike/demo");

    assert.strictEqual(capabilities, "error");
  });

  it("tells of an error for a body that isn't JSON", async function () {
    const capabilities = await client(new StreamingTransport(200, ["<html>"])).load("spike/demo");

    assert.strictEqual(capabilities, "error");
  });

  it("tells when the backend can't be reached", async function () {
    const capabilities = await client(new StreamingTransport(undefined)).load("spike/demo");

    assert.strictEqual(capabilities, "unreachable");
  });

  it("asks nothing without a secret", async function () {
    const transport = new StreamingTransport(200, [JSON.stringify(reply)]);

    const capabilities = await client(transport, "").load("spike/demo");

    assert.deepStrictEqual([capabilities, transport.requests.length], ["secret-missing", 0]);
  });
});
