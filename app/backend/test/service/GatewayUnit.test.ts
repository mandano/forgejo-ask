import assert from "node:assert";
import { describe, it } from "node:test";
import ContainerServiceLines from "../../src/service/ContainerServiceLines";
import GatewayUnit from "../../src/service/GatewayUnit";
import UnitQuoting from "../../src/service/UnitQuoting";

describe("GatewayUnit", function () {
  const quoting = new UnitQuoting();
  const unit = new GatewayUnit(new ContainerServiceLines(quoting), quoting).build(["run", "image"]);
  const lines = unit.split("\n");

  it("wants the backend", function () {
    assert.ok(lines.includes("Wants=forgejo-ask-backend.service"));
  });

  it("isn't bound to the backend, whose crash would stop it for good", function () {
    assert.ok(!unit.includes("BindsTo="));
  });

  it("counts as started once the proxy answers", function () {
    const wait = lines.find((line) => line.startsWith("ExecStartPost="));

    assert.strictEqual(
      wait,
      'ExecStartPost=/bin/sh -c "until podman exec forgejo-ask-service-gateway node app/backend/dist/gatewayProbe.mjs 2>/dev/null; do kill -0 \\"$$MAINPID\\" || exit 1; sleep 0.2; done"',
    );
  });

  it("starts at login", function () {
    assert.ok(lines.includes("WantedBy=default.target"));
  });
});
