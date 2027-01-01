import assert from "node:assert";
import { describe, it } from "node:test";
import ProtocolVersionCheck from "../../src/backend/ProtocolVersionCheck";

describe("ProtocolVersionCheck", function () {
  const check = new ProtocolVersionCheck(2, "userscript");

  it("accepts the same version", function () {
    assert.strictEqual(check.mismatch(2), undefined);
  });

  it("asks to update the userscript for a newer backend", function () {
    assert.strictEqual(check.mismatch(3), "The backend speaks protocol version 3, this userscript version 2. Update the userscript.");
  });

  it("names the extension when it is the outdated side", function () {
    const extension = new ProtocolVersionCheck(2, "extension");

    assert.strictEqual(extension.mismatch(3), "The backend speaks protocol version 3, this extension version 2. Update the extension.");
  });

  it("asks to update the backend for an older backend", function () {
    assert.strictEqual(check.mismatch(1), "The backend speaks protocol version 1, this userscript version 2. Update the backend.");
  });
});
