import assert from "node:assert";
import { describe, it } from "node:test";
import BackendCapabilities from "../../src/app/BackendCapabilities";
import CapabilitiesClient from "../backend/CapabilitiesClient";
import CapabilitiesListener from "./CapabilitiesListener";
import CreateCapabilities from "./CreateCapabilities";
import HeldCapabilitiesClient from "./HeldCapabilitiesClient";

describe("BackendCapabilities", function () {
  const reply = new CreateCapabilities().run();

  it("is unknown before the first reply", function () {
    const capabilities = new BackendCapabilities(new CapabilitiesClient(reply), "spike/demo");

    assert.strictEqual(capabilities.current, undefined);
  });

  it("asks about its repository", async function () {
    const client = new CapabilitiesClient(reply);
    const capabilities = new BackendCapabilities(client, "spike/demo");

    await capabilities.refresh();

    assert.deepStrictEqual(client.repos, ["spike/demo"]);
  });

  it("keeps the reply", async function () {
    const capabilities = new BackendCapabilities(new CapabilitiesClient(reply), "spike/demo");

    await capabilities.refresh();

    assert.deepStrictEqual(capabilities.current, reply);
  });

  it("forgets the reply when the backend is no longer reached", async function () {
    const client = new CapabilitiesClient(reply);
    const capabilities = new BackendCapabilities(client, "spike/demo");
    await capabilities.refresh();
    client.reply = "unreachable";

    await capabilities.refresh();

    assert.strictEqual(capabilities.current, undefined);
  });

  it("has no outage before the first reply", function () {
    const capabilities = new BackendCapabilities(new CapabilitiesClient("secret-rejected"), "spike/demo");

    assert.strictEqual(capabilities.outage, undefined);
  });

  it("keeps why the backend gave no reply", async function () {
    const capabilities = new BackendCapabilities(new CapabilitiesClient("secret-rejected"), "spike/demo");

    await capabilities.refresh();

    assert.strictEqual(capabilities.outage, "secret-rejected");
  });

  it("forgets the outage once the backend answers", async function () {
    const client = new CapabilitiesClient("secret-rejected");
    const capabilities = new BackendCapabilities(client, "spike/demo");
    await capabilities.refresh();
    client.reply = reply;

    await capabilities.refresh();

    assert.strictEqual(capabilities.outage, undefined);
  });

  it("tells its listener", async function () {
    const capabilities = new BackendCapabilities(new CapabilitiesClient(reply), "spike/demo");
    const listener = new CapabilitiesListener();
    capabilities.listen(listener);

    await capabilities.refresh();

    assert.strictEqual(listener.calls, 1);
  });

  it("drops a reply that arrives after a newer one", async function () {
    const client = new HeldCapabilitiesClient();
    const capabilities = new BackendCapabilities(client, "spike/demo");
    const older = capabilities.refresh();
    const newer = capabilities.refresh();
    const [first, second] = client.pending;
    if (first === undefined || second === undefined) {
      assert.fail("both refreshes should have asked");
    }

    second(reply);
    await newer;
    first("unreachable");
    await older;

    assert.deepStrictEqual(capabilities.current, reply);
  });
});
