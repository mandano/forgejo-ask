import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import BackendCapabilities from "../../src/app/BackendCapabilities";
import GatedPageStart from "../../src/app/GatedPageStart";
import CapabilitiesClient from "../backend/CapabilitiesClient";
import PageStart from "../ui/PageStart";
import CreateCapabilities from "./CreateCapabilities";

describe("GatedPageStart", function () {
  const { document } = parseHTML('<div id="diff-file-boxes"></div>');

  async function started(client: CapabilitiesClient): Promise<number> {
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    const start = new PageStart();
    const capabilities = new BackendCapabilities(client, "spike/p11");

    await new GatedPageStart(capabilities, "commit", start).run(root);

    return start.roots.length;
  }

  it("starts when the backend answers commit questions", async function () {
    const client = new CapabilitiesClient(new CreateCapabilities().run());

    assert.strictEqual(await started(client), 1);
  });

  it("does not start when the backend answers PR questions only", async function () {
    const client = new CapabilitiesClient(new CreateCapabilities().run({ targets: ["pr"] }));

    assert.strictEqual(await started(client), 0);
  });

  it("does not start while the backend can't be reached", async function () {
    const client = new CapabilitiesClient("unreachable");

    assert.strictEqual(await started(client), 0);
  });

  it("starts through start() once the backend answered", async function () {
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    const start = new PageStart();
    const reply = new CreateCapabilities().run();
    const client = new CapabilitiesClient(reply);
    const capabilities = new BackendCapabilities(client, "spike/p11");
    const gated = new GatedPageStart(capabilities, "commit", start);

    gated.start(root);
    await new Promise((resolve) => setImmediate(resolve));

    assert.strictEqual(start.roots.length, 1);
  });

  it("asks the backend about the page's repository", async function () {
    const client = new CapabilitiesClient(new CreateCapabilities().run());

    await started(client);

    assert.deepStrictEqual(client.repos, ["spike/p11"]);
  });
});
