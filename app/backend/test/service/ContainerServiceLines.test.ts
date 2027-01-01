import assert from "node:assert";
import { describe, it } from "node:test";
import ContainerServiceLines from "../../src/service/ContainerServiceLines";
import UnitQuoting from "../../src/service/UnitQuoting";

describe("ContainerServiceLines", function () {
  const serviceLines = new ContainerServiceLines(new UnitQuoting());

  it("runs podman in the foreground, restarts it and removes the container by name", function () {
    const lines = serviceLines.build("ask", ["run", "--volume", "/a dir:/a dir:ro", "image"]);

    assert.deepStrictEqual(lines, [
      "Type=exec",
      'ExecStart=podman "run" "--volume" "/a dir:/a dir:ro" "image"',
      'ExecStop=podman "rm" "-f" "-i" "ask"',
      'ExecStopPost=podman "rm" "-f" "-i" "ask"',
      "KillMode=mixed",
      "Restart=always",
      "RestartSec=5",
    ]);
  });
});
