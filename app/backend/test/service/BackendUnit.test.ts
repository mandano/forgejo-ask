import assert from "node:assert";
import { describe, it } from "node:test";
import BackendUnit from "../../src/service/BackendUnit";
import ContainerServiceLines from "../../src/service/ContainerServiceLines";
import UnitQuoting from "../../src/service/UnitQuoting";

describe("BackendUnit", function () {
  const quoting = new UnitQuoting();
  const settings = new Map([["FORGEJO_ASK_MODELS", '[{"id":"a"}]']]);
  const unit = new BackendUnit(new ContainerServiceLines(quoting), quoting).build(["run", "image"], settings);
  const lines = unit.split("\n");

  it("stops with the gateway", function () {
    assert.ok(lines.includes("BindsTo=forgejo-ask-gateway.service"));
  });

  it("starts after the gateway", function () {
    assert.ok(lines.includes("After=forgejo-ask-gateway.service"));
  });

  it("holds the settings podman passes on by name", function () {
    assert.ok(lines.includes('Environment="FORGEJO_ASK_MODELS=[{\\"id\\":\\"a\\"}]"'));
  });

  it("isn't enabled on its own, since the gateway starts it", function () {
    assert.ok(!lines.includes("[Install]"));
  });
});
