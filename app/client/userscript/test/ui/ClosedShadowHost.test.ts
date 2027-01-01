import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import ClosedShadowHost from "../../src/ui/ClosedShadowHost";
import OpenThreadsModal from "../../src/ui/OpenThreadsModal";

describe("ClosedShadowHost", function () {
  const { document } = parseHTML("<html><body></body></html>");

  it("keeps the popup out of the page's reach", function () {
    const mount = new ClosedShadowHost(document).create();
    const marker = document.createElement("p");
    marker.textContent = "inside";

    mount.root.append(marker);

    assert.deepStrictEqual([mount.host.shadowRoot === null, mount.host.textContent], [true, ""]);
  });

  it("doesn't put the host into the page", function () {
    const mount = new ClosedShadowHost(document).create();

    assert.strictEqual(mount.host.isConnected, false);
  });

  it("marks the host as the settings popup's by default", function () {
    const mount = new ClosedShadowHost(document).create();

    assert.strictEqual(mount.host.className, ClosedShadowHost.HOST_CLASS);
  });

  it("marks the host with the given class", function () {
    const mount = new ClosedShadowHost(document, OpenThreadsModal.HOST_CLASS).create();

    assert.strictEqual(mount.host.className, OpenThreadsModal.HOST_CLASS);
  });
});
