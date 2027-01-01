import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import SitesForm from "../../src/settings/SitesForm";
import type SiteTrust from "../../src/trust/SiteTrust";
import CreateSiteTrust from "../trust/CreateSiteTrust";
import ValueStore from "./ValueStore";

describe("SitesForm", function () {
  let reloads: number;
  let trust: SiteTrust;
  let form: SitesForm;

  beforeEach(function () {
    reloads = 0;
    const values = new ValueStore();
    const createTrust = new CreateSiteTrust();
    trust = createTrust.run(values);
    trust.trust();
    createTrust.run(values, CreateSiteTrust.ELSEWHERE).trust();
    form = new SitesForm(trust, function () {
      reloads += 1;
    });
  });

  it("shows the trusted sites", function () {
    assert.deepStrictEqual(form.view().trustedOrigins, [CreateSiteTrust.HERE, CreateSiteTrust.ELSEWHERE]);
  });

  it("shows that this site is switched off", function () {
    trust.switchOff();

    assert.strictEqual(form.view().isOff, true);
  });

  it("removes a site's trust", function () {
    form.untrust(CreateSiteTrust.ELSEWHERE);

    assert.deepStrictEqual(form.view().trustedOrigins, [CreateSiteTrust.HERE]);
  });

  it("reloads the page when this site's trust is removed", function () {
    form.untrust(CreateSiteTrust.HERE);

    assert.strictEqual(reloads, 1);
  });

  it("doesn't reload the page when another site's trust is removed", function () {
    form.untrust(CreateSiteTrust.ELSEWHERE);

    assert.strictEqual(reloads, 0);
  });

  it("switches this site off", function () {
    form.switchOffHere();

    assert.strictEqual(trust.state, "off");
  });

  it("reloads the page when this site is switched off", function () {
    form.switchOffHere();

    assert.strictEqual(reloads, 1);
  });

  it("switches a site back on", function () {
    trust.switchOff();

    form.switchOn(CreateSiteTrust.HERE);

    assert.strictEqual(trust.state, "untrusted");
  });

  it("reloads the page when this site is switched back on", function () {
    trust.switchOff();

    form.switchOn(CreateSiteTrust.HERE);

    assert.strictEqual(reloads, 1);
  });
});
