import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import TrustedSiteTransport from "../../src/backend/TrustedSiteTransport";
import type SiteTrust from "../../src/trust/SiteTrust";
import CreateSiteTrust from "../trust/CreateSiteTrust";
import StreamingTransport from "./StreamingTransport";
import TransportListener from "./TransportListener";

describe("TrustedSiteTransport", function () {
  const request: TransportRequestDto = { method: "GET", url: "http://127.0.0.1:8787/v1/capabilities", headers: {} };
  let trust: SiteTrust;
  let inner: StreamingTransport;
  let transport: TrustedSiteTransport;

  beforeEach(function () {
    trust = new CreateSiteTrust().run();
    inner = new StreamingTransport(200);
    transport = new TrustedSiteTransport(trust, inner);
  });

  function send(): Promise<void> {
    return transport.send(request, new TransportListener(), new AbortController().signal);
  }

  it("sends from a trusted site", async function () {
    trust.trust();

    await send();

    assert.deepStrictEqual(inner.requests, [request]);
  });

  it("rejects on an untrusted site", async function () {
    await assert.rejects(send());
  });

  it("sends nothing from an untrusted site", async function () {
    await assert.rejects(send());

    assert.strictEqual(inner.requests.length, 0);
  });

  it("sends nothing once the trust was removed", async function () {
    trust.trust();
    trust.untrust(CreateSiteTrust.HERE);

    await assert.rejects(send());

    assert.strictEqual(inner.requests.length, 0);
  });

  it("sends nothing from a switched-off site", async function () {
    trust.trust();
    trust.switchOff();

    await assert.rejects(send());

    assert.strictEqual(inner.requests.length, 0);
  });
});
