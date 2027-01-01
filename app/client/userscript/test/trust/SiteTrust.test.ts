import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import type SiteTrust from "../../src/trust/SiteTrust";
import ValueStore from "../settings/ValueStore";
import CreateSiteTrust from "./CreateSiteTrust";

describe("SiteTrust", function () {
  const createTrust = new CreateSiteTrust();
  let values: ValueStore;
  let trust: SiteTrust;

  beforeEach(function () {
    values = new ValueStore();
    trust = createTrust.run(values);
  });

  it("doesn't trust a new site", function () {
    assert.strictEqual(trust.state, "untrusted");
  });

  it("trusts a site the user trusted", function () {
    trust.trust();

    assert.strictEqual(trust.state, "trusted");
  });

  it("doesn't trust another site along with this one", function () {
    trust.trust();
    const elsewhere = createTrust.run(values, CreateSiteTrust.ELSEWHERE);

    assert.strictEqual(elsewhere.state, "untrusted");
  });

  it("no longer trusts a removed site", function () {
    trust.trust();

    trust.untrust(CreateSiteTrust.HERE);

    assert.strictEqual(trust.state, "untrusted");
  });

  it("asks for a purge on a site removed from elsewhere", function () {
    trust.trust();
    const elsewhere = createTrust.run(values, CreateSiteTrust.ELSEWHERE);

    elsewhere.untrust(CreateSiteTrust.HERE);

    assert.strictEqual(trust.needsPurge, true);
  });

  it("asks for no purge where the removal was made", function () {
    const elsewhere = createTrust.run(values, CreateSiteTrust.ELSEWHERE);

    elsewhere.untrust(CreateSiteTrust.HERE);

    assert.strictEqual(elsewhere.needsPurge, false);
  });

  it("needs no purge once purged", function () {
    trust.untrust(CreateSiteTrust.HERE);

    trust.purged();

    assert.strictEqual(trust.needsPurge, false);
  });

  it("is off once switched off", function () {
    trust.trust();

    trust.switchOff();

    assert.strictEqual(trust.state, "off");
  });

  it("asks for a purge when switched off", function () {
    trust.trust();

    trust.switchOff();

    assert.strictEqual(trust.needsPurge, true);
  });

  it("isn't trusted once switched back on", function () {
    trust.trust();
    trust.switchOff();

    trust.switchOn(CreateSiteTrust.HERE);

    assert.strictEqual(trust.state, "untrusted");
  });

  it("lists the trusted sites", function () {
    trust.trust();

    assert.deepStrictEqual(trust.trustedOrigins, [CreateSiteTrust.HERE]);
  });

  it("lists the switched-off sites", function () {
    trust.switchOff();

    assert.deepStrictEqual(trust.offOrigins, [CreateSiteTrust.HERE]);
  });
});
