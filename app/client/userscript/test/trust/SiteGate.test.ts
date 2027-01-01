import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { parseHTML } from "linkedom";
import SiteGate from "../../src/trust/SiteGate";
import type SiteTrust from "../../src/trust/SiteTrust";
import CreateSiteTrust from "./CreateSiteTrust";
import LockedPage from "./LockedPage";
import SiteTrustedListener from "./SiteTrustedListener";
import TrustDialog from "./TrustDialog";

describe("SiteGate", function () {
  let trust: SiteTrust;
  let page: LockedPage;
  let dialog: TrustDialog;
  let listener: SiteTrustedListener;
  let gate: SiteGate;

  beforeEach(function () {
    const { document } = parseHTML("<html><body></body></html>");
    trust = new CreateSiteTrust().run();
    page = new LockedPage();
    dialog = new TrustDialog();
    listener = new SiteTrustedListener();
    gate = new SiteGate(trust, page, dialog);
    gate.listen(listener);
    gate.start(document.body);
  });

  it("shows the locked page", function () {
    assert.deepStrictEqual(page.calls, ["show"]);
  });

  it("opens no dialog by itself", function () {
    assert.strictEqual(dialog.opened, 0);
  });

  it("opens the dialog on a click on a grey button", function () {
    gate.onAsk({}, undefined);

    assert.strictEqual(dialog.opened, 1);
  });

  it("opens the dialog on a click on the badge", function () {
    gate.onLockedBadge();

    assert.strictEqual(dialog.opened, 1);
  });

  it("trusts the site on Trust", function () {
    gate.onTrust();

    assert.strictEqual(trust.state, "trusted");
  });

  it("takes the locked page away on Trust", function () {
    gate.onTrust();

    assert.deepStrictEqual(page.calls, ["show", "remove"]);
  });

  it("hands over the clicked target on Trust", function () {
    const target = { filePath: "src/a.ts" };
    gate.onAsk(target, undefined);

    gate.onTrust();

    assert.deepStrictEqual(listener.clicks, [{ target, anchor: undefined }]);
  });

  it("hands over no target when the badge was clicked last", function () {
    gate.onAsk({ filePath: "src/a.ts" }, undefined);
    gate.onLockedBadge();

    gate.onTrust();

    assert.deepStrictEqual(listener.clicks, [undefined]);
  });

  it("switches the site off", function () {
    gate.onSwitchOff();

    assert.strictEqual(trust.state, "off");
  });

  it("takes the locked page away when the site is switched off", function () {
    gate.onSwitchOff();

    assert.deepStrictEqual(page.calls, ["show", "remove"]);
  });

  it("doesn't start the page when the site is switched off", function () {
    gate.onSwitchOff();

    assert.strictEqual(listener.clicks.length, 0);
  });
});
