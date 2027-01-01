import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import BackendCapabilities from "../../src/app/BackendCapabilities";
import PrPageStart from "../../src/app/PrPageStart";
import CapabilitiesClient from "../backend/CapabilitiesClient";
import PageStart from "../ui/PageStart";
import CreateCapabilities from "./CreateCapabilities";
import ThreadRelocation from "./ThreadRelocation";

type Setup = { start: PrPageStart; root: Element; diffStart: PageStart; client: CapabilitiesClient; relocation: ThreadRelocation };

describe("PrPageStart", function () {
  function setup(): Setup {
    const { document } = parseHTML('<div id="diff-file-boxes"></div>');
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    const reply = new CreateCapabilities().run();
    const client = new CapabilitiesClient(reply);
    const capabilities = new BackendCapabilities(client, "spike/demo");
    const diffStart = new PageStart();
    const relocation = new ThreadRelocation();
    const start = new PrPageStart(diffStart, capabilities, relocation);
    return { start, root, diffStart, client, relocation };
  }

  it("starts the diff page at once", function () {
    const { start, root, diffStart } = setup();

    start.start(root);

    assert.strictEqual(diffStart.roots.length, 1);
  });

  it("asks the backend what it offers for the repository", function () {
    const { start, root, client } = setup();

    start.start(root);

    assert.deepStrictEqual(client.repos, ["spike/demo"]);
  });

  it("relocates the line threads", function () {
    const { start, root, relocation } = setup();

    start.start(root);

    assert.strictEqual(relocation.runs, 1);
  });
});
