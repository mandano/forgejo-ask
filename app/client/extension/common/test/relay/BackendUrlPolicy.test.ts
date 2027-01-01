import assert from "node:assert";
import { describe, it } from "node:test";
import BackendUrlPolicy from "../../src/relay/BackendUrlPolicy";
import LoopbackUrlPolicy from "../../src/relay/LoopbackUrlPolicy";
import BackendAddress from "./BackendAddress";

describe("BackendUrlPolicy", function () {
  function createFor(address: string | undefined): BackendUrlPolicy {
    return new BackendUrlPolicy(new LoopbackUrlPolicy(), new BackendAddress(address));
  }

  function create(): BackendUrlPolicy {
    return createFor(BackendAddress.URL);
  }

  for (const url of [
    "http://127.0.0.1:8787/v1/questions",
    "http://127.0.0.1:8787/v1/sessions/session-1",
    "http://127.0.0.1:8787/v1/repos/spike/demo/capabilities?origin=https%3A%2F%2Fforgejo.example",
  ]) {
    it(`allows ${url}`, async function () {
      assert.strictEqual(await create().isAllowed(url), true);
    });
  }

  for (const { reason, url } of [
    { reason: "another port on this machine", url: "http://127.0.0.1:3000/v1/questions" },
    { reason: "another name for this machine", url: "http://localhost:8787/v1/questions" },
    { reason: "a path outside the API", url: "http://127.0.0.1:8787/admin" },
    { reason: "the backend's root", url: "http://127.0.0.1:8787/" },
    { reason: "a path that only starts like the API's", url: "http://127.0.0.1:8787/v1x/questions" },
    { reason: "a path that climbs out of the API", url: "http://127.0.0.1:8787/v1/../admin" },
    { reason: "an encoded path that climbs out of the API", url: "http://127.0.0.1:8787/v1/%2e%2e/admin" },
    { reason: "a URL with credentials", url: "http://user:password@127.0.0.1:8787/v1/questions" },
    { reason: "another machine", url: "http://192.168.1.1:8787/v1/questions" },
    { reason: "something that is no URL", url: "/v1/questions" },
  ]) {
    it(`refuses ${reason}`, async function () {
      assert.strictEqual(await create().isAllowed(url), false);
    });
  }

  it("allows the API below the folder of the backend's address", async function () {
    const policy = createFor("http://localhost:8080/ask/");

    assert.strictEqual(await policy.isAllowed("http://localhost:8080/ask/v1/questions"), true);
  });

  it("refuses the API outside the folder of the backend's address", async function () {
    const policy = createFor("http://localhost:8080/ask");

    assert.strictEqual(await policy.isAllowed("http://localhost:8080/v1/questions"), false);
  });

  it("refuses everything when the settings can't be read", async function () {
    const policy = createFor(undefined);

    assert.strictEqual(await policy.isAllowed("http://127.0.0.1:8787/v1/questions"), false);
  });

  it("refuses everything when the stored address is no URL", async function () {
    const policy = createFor("127.0.0.1:8787");

    assert.strictEqual(await policy.isAllowed("http://127.0.0.1:8787/v1/questions"), false);
  });

  it("refuses a backend off this machine, which the extension has no permission for", async function () {
    const policy = createFor("http://192.168.1.1:8787");

    assert.strictEqual(await policy.isAllowed("http://192.168.1.1:8787/v1/questions"), false);
  });
});
