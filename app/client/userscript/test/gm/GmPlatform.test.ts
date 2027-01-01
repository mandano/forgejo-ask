import assert from "node:assert";
import { describe, it } from "node:test";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import GmPlatform from "../../src/gm/GmPlatform";
import TransportListener from "../backend/TransportListener";
import Fetch from "../context/Fetch";
import Timer from "../timing/Timer";
import Gm from "./Gm";

describe("GmPlatform", function () {
  const request: TransportRequestDto = { method: "GET", url: "http://127.0.0.1:8787/v1/models", headers: {} };
  const signal = new AbortController().signal;

  function create(gm: Gm, protocol = "http:", fetch = new Fetch()): GmPlatform {
    return new GmPlatform(gm.api(), protocol, (input) => fetch.run(input), new Timer());
  }

  it("keeps values in the userscript manager", function () {
    const gm = new Gm();
    const platform = create(gm);

    platform.values.set("secret", "s3cret");

    assert.strictEqual(gm.values.get("secret"), "s3cret");
  });

  it("reaches the backend with fetch from an http page", async function () {
    const fetch = new Fetch();
    const platform = create(new Gm(), "http:", fetch);

    // The double refuses every request.
    const sending = platform.backendTransport.send(request, new TransportListener(), signal);
    await assert.rejects(sending);

    assert.deepStrictEqual(fetch.urls, [request.url]);
  });

  it("reaches the backend with GM_xmlhttpRequest from an https page", function () {
    const gm = new Gm();
    const platform = create(gm, "https:");

    void platform.backendTransport.send(request, new TransportListener(), signal);

    assert.strictEqual(gm.xhr.sent().url, request.url);
  });

  it("asks Tampermonkey for a stream", function () {
    const gm = new Gm("Tampermonkey");
    const platform = create(gm, "https:");

    void platform.backendTransport.send(request, new TransportListener(), signal);

    assert.strictEqual(gm.xhr.sent().responseType, "stream");
  });

  it("asks Violentmonkey for no response type, which would lose the text", function () {
    const gm = new Gm("Violentmonkey");
    const platform = create(gm, "https:");

    void platform.backendTransport.send(request, new TransportListener(), signal);

    assert.strictEqual(gm.xhr.sent().responseType, undefined);
  });

  it("asks a manager without a name for no response type", function () {
    const gm = new Gm();
    const platform = create(gm, "https:");

    void platform.backendTransport.send(request, new TransportListener(), signal);

    assert.strictEqual(gm.xhr.sent().responseType, undefined);
  });

  it("adds its menu entries to the userscript manager", function () {
    const gm = new Gm();
    const platform = create(gm);

    platform.menu.addSettings(function () {});

    assert.strictEqual(gm.commands.length, 1);
  });

  it("shares one value store", function () {
    const platform = create(new Gm());

    assert.ok(platform.values === platform.values);
  });

  it("shares one transport", function () {
    const platform = create(new Gm());

    assert.ok(platform.backendTransport === platform.backendTransport);
  });

  it("shares one menu", function () {
    const platform = create(new Gm());

    assert.ok(platform.menu === platform.menu);
  });
});
