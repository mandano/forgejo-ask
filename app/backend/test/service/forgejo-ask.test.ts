import assert from "node:assert";
import fs from "node:fs";
import { afterEach, beforeEach, describe, it } from "node:test";
import ServiceNames from "../../src/service/ServiceNames";
import ServiceWorld from "./ServiceWorld";

describe("forgejo-ask.sh", function () {
  const settingsFile = ".config/forgejo-ask/settings.env";
  const backendUnit = ".config/systemd/user/forgejo-ask-backend.service";
  let world: ServiceWorld;

  beforeEach(function () {
    world = new ServiceWorld();
  });

  afterEach(function () {
    world.remove();
  });

  it("uses the names of ServiceNames.ts", function () {
    const script = fs.readFileSync(ServiceWorld.SCRIPT, "utf8");
    const names = [
      ServiceNames.GATEWAY_UNIT,
      ServiceNames.BACKEND_UNIT,
      ServiceNames.GATEWAY_CONTAINER,
      ServiceNames.BACKEND_CONTAINER,
      ServiceNames.PAIR.socketVolume,
      ServiceNames.PAIR.dataVolume,
    ];

    assert.deepStrictEqual(names.filter((name) => !script.includes(`="${name}"\n`)), []);
  });

  it("names install.sh when nothing is installed", function () {
    const { exitCode, output } = world.run(["apply"]);

    assert.deepStrictEqual([exitCode, output], [1, "forgejo-ask: the backend isn't installed; run install.sh\n"]);
  });

  it("refuses an unknown command", function () {
    assert.strictEqual(world.run(["restart"]).exitCode, 2);
  });

  describe("apply", function () {
    it("writes the units the image prints", function () {
      world.install();
      world.run(["apply"]);

      assert.strictEqual(world.homeFile(backendUnit), "backend localhost/forgejo-ask-service:1.0.0\n");
    });

    it("gives the image every podman secret by name", function () {
      world.install();
      const { calls } = world.run(["apply"]);
      const generate = calls.find((call) => call.includes("units.mjs backend"));

      assert.match(String(generate), / --secret forgejo-ask-ANTHROPIC_API_KEY,type=env,target=ANTHROPIC_API_KEY /);
    });

    it("restarts the gateway, which starts the backend", function () {
      world.install();
      const { calls } = world.run(["apply"]);

      assert.ok(calls.includes("systemctl --user restart forgejo-ask-gateway.service"), calls.join("\n"));
    });

    it("prints only the message of a refused setting", function () {
      world.install();
      world.writeSettings("bad\n");
      const { output } = world.run(["apply"]);

      assert.match(output, /^The settings can't be used: the setting is bad\nNothing was changed\./);
    });

    it("keeps the running units when a setting is refused", function () {
      world.install();
      world.writeSettings("bad\n");
      const { calls } = world.run(["apply"]);

      assert.deepStrictEqual([world.homeFile(backendUnit), calls.some((call) => call.startsWith("systemctl"))], ["old backend\n", false]);
    });

    it("fails when the backend doesn't come up", function () {
      world.install();
      world.breakVersion("1.0.0");

      assert.strictEqual(world.run(["apply"]).exitCode, 1);
    });

    it("leaves no temporary file", function () {
      world.install();
      world.run(["apply"]);

      assert.deepStrictEqual(world.temporaryFiles(), []);
    });
  });

  describe("status", function () {
    it("shows the version, the address, the sites and the units", function () {
      world.install();
      const { output } = world.run(["status"]);

      assert.strictEqual(
        output,
        "Version: 1.0.0\nAddress: http://127.0.0.1:8787\nSites:   https://one.example.org\nGateway: active\nBackend: active\n",
      );
    });

    it("fails when a unit isn't running", function () {
      world.install();
      world.setUnitState("failed");

      assert.strictEqual(world.run(["status"]).exitCode, 1);
    });
  });

  describe("add-site", function () {
    it("adds the site to the settings", function () {
      world.install();
      world.run(["add-site", "https://two.example.org/"], "\n");

      assert.strictEqual(world.homeFile(settingsFile), "FORGEJO_ASK_ALLOWED_ORIGIN=https://one.example.org,https://two.example.org\n");
    });

    it("adds the site's token to the stored ones", function () {
      world.install();
      world.storeSecret("FORGEJO_ASK_FORGEJO_TOKEN", "https://one.example.org=t1");
      world.run(["add-site", "https://two.example.org"], "t2\n");

      assert.strictEqual(world.secret("FORGEJO_ASK_FORGEJO_TOKEN"), "https://one.example.org=t1,https://two.example.org=t2");
    });

    it("stores the first token", function () {
      world.install();
      world.run(["add-site", "https://two.example.org"], "t2\n");

      assert.strictEqual(world.secret("FORGEJO_ASK_FORGEJO_TOKEN"), "https://two.example.org=t2");
    });

    it("puts the token on no command line", function () {
      world.install();
      const { calls } = world.run(["add-site", "https://two.example.org"], "s3cret\n");

      assert.ok(!calls.join("\n").includes("s3cret"));
    });

    it("refuses an address with a path", function () {
      world.install();

      assert.strictEqual(world.run(["add-site", "https://two.example.org/owner"]).exitCode, 1);
    });

    it("changes nothing for a site that is listed", function () {
      world.install();

      assert.deepStrictEqual(world.run(["add-site", "https://one.example.org"]).calls, []);
    });

    it("restores the settings when the backend refuses them", function () {
      world.install();
      world.run(["add-site", "https://bad.example.org"], "\n");

      assert.strictEqual(world.homeFile(settingsFile), "FORGEJO_ASK_ALLOWED_ORIGIN=https://one.example.org\n");
    });

    it("restores the tokens when the backend refuses the site", function () {
      world.install();
      world.storeSecret("FORGEJO_ASK_FORGEJO_TOKEN", "https://one.example.org=t1");
      world.run(["add-site", "https://bad.example.org"], "t2\n");

      assert.strictEqual(world.secret("FORGEJO_ASK_FORGEJO_TOKEN"), "https://one.example.org=t1");
    });
  });

  describe("activate", function () {
    it("switches to the new version and removes the old image", function () {
      world.install();
      world.run(["activate", world.createPackage("1.1.0")]);

      assert.deepStrictEqual(
        [world.homeFile(".config/forgejo-ask/image"), world.leftOver().includes("1.0.0")],
        ["localhost/forgejo-ask-service:1.1.0\n", false],
      );
    });

    it("replaces the command with the new version's", function () {
      world.install();
      world.run(["activate", world.createPackage("1.1.0")]);

      assert.match(String(world.homeFile(".local/bin/forgejo-ask")), /^#!\/bin\/sh\n/);
    });

    it("goes back to the old version when the new one doesn't come up", function () {
      world.install();
      world.breakVersion("1.1.0");
      const { exitCode } = world.run(["activate", world.createPackage("1.1.0")]);

      assert.deepStrictEqual(
        [exitCode, world.homeFile(backendUnit), world.homeFile(".config/forgejo-ask/image"), world.leftOver().includes("1.1.0")],
        [1, "backend localhost/forgejo-ask-service:1.0.0\n", "localhost/forgejo-ask-service:1.0.0\n", false],
      );
    });

    it("records a first install whose settings are refused, so apply can finish it", function () {
      world.writeSettings("bad\n");
      const { exitCode } = world.run(["activate", world.createPackage("1.0.0")]);

      assert.deepStrictEqual([exitCode, world.homeFile(".config/forgejo-ask/image")], [1, "localhost/forgejo-ask-service:1.0.0\n"]);
    });
  });

  describe("update", function () {
    it("switches to the version it fetched", function () {
      world.install();
      world.publish("1.1.0");
      world.run(["update"]);

      assert.strictEqual(world.homeFile(".config/forgejo-ask/image"), "localhost/forgejo-ask-service:1.1.0\n");
    });

    it("fetches the newest version from the latest release on GitHub", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      const { calls } = world.run(["update"]);
      const fetched = calls.filter((call) => call.startsWith("npm "));

      assert.deepStrictEqual(fetched, [
        "npm pack --loglevel=error https://github.com/mandano/forgejo-ask/releases/latest/download/forgejo-ask.tgz",
      ]);
    });

    it("fetches a named version from its release on GitHub", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      const { calls } = world.run(["update", "1.1.0"]);
      const fetched = calls.filter((call) => call.startsWith("npm "));

      assert.deepStrictEqual(fetched, [
        "npm pack --loglevel=error https://github.com/mandano/forgejo-ask/releases/download/backend@1.1.0/forgejo-ask.tgz",
      ]);
    });

    it("fetches from the npm registry the installation named", function () {
      world.install();
      world.publish("1.1.0");
      const { calls } = world.run(["update", "1.1.0"]);
      const fetched = calls.filter((call) => call.startsWith("npm "));

      assert.deepStrictEqual(fetched, ["npm pack --loglevel=error --registry https://registry.example.org/ forgejo-ask@1.1.0"]);
    });

    it("asks the release of the fetched version for its build attestation", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      const { calls } = world.run(["update"]);

      assert.ok(calls.some((call) => call.includes("/releases/download/backend@1.1.0/forgejo-ask.tgz.sigstore.json")));
    });

    it("has cosign check that the release workflow built that version from its tag", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      const { calls } = world.run(["update"]);
      const checks = calls.filter((call) => call.includes("verify-blob-attestation"));

      assert.match(
        checks.join("\n"),
        /^podman run .* --digest [0-9a-f]{64} .* --certificate-identity https:\/\/github\.com\/mandano\/forgejo-ask\/\.github\/workflows\/release-backend\.yaml@refs\/tags\/backend@1\.1\.0 --certificate-github-workflow-repository mandano\/forgejo-ask$/,
      );
    });

    it("keeps the installed version when the release workflow didn't build the package", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      world.forgeRelease();
      const { exitCode } = world.run(["update"]);

      assert.deepStrictEqual([exitCode, world.homeFile(".config/forgejo-ask/image")], [1, "localhost/forgejo-ask-service:1.0.0\n"]);
    });

    it("keeps the installed version when the release has no build attestation", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      world.removeAttestation();
      const { exitCode } = world.run(["update"]);

      assert.deepStrictEqual([exitCode, world.homeFile(".config/forgejo-ask/image")], [1, "localhost/forgejo-ask-service:1.0.0\n"]);
    });

    it("refuses a release that holds another version than its own", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      const { exitCode, output } = world.run(["update", "1.2.0"]);

      assert.deepStrictEqual([exitCode, output.includes("the release of version 1.2.0 holds version 1.1.0")], [1, true]);
    });

    it("removes cosign's image again", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      const { calls } = world.run(["update"]);

      assert.ok(calls.some((call) => call.startsWith("podman rmi ghcr.io/sigstore/cosign/cosign:")));
    });

    it("leaves nothing of the download behind when the package is refused", function () {
      world.install();
      world.forgetRegistry();
      world.publish("1.1.0");
      world.forgeRelease();
      world.run(["update"]);

      assert.deepStrictEqual(world.temporaryFiles(), []);
    });

    it("doesn't check a package from an npm registry", function () {
      world.install();
      world.publish("1.1.0");
      const { calls } = world.run(["update"]);

      assert.deepStrictEqual(calls.filter((call) => call.includes("verify-blob-attestation")), []);
    });

    it("builds nothing for the version that is installed", function () {
      world.install();
      world.publish("1.0.0");
      const { calls } = world.run(["update"]);

      assert.deepStrictEqual(calls.filter((call) => call.startsWith("podman build")), []);
    });
  });

  describe("logs", function () {
    it("asks for what the containers' programs wrote", function () {
      const { calls } = world.run(["logs", "-f"]);

      assert.deepStrictEqual(calls, [
        "journalctl --user --output=cat -f _SYSTEMD_USER_UNIT=forgejo-ask-gateway.service _TRANSPORT=stdout + _SYSTEMD_USER_UNIT=forgejo-ask-backend.service _TRANSPORT=stdout",
      ]);
    });
  });

  describe("uninstall", function () {
    it("removes nothing without a yes", function () {
      world.install();
      const before = world.leftOver();
      world.run(["uninstall"], "\n");

      assert.deepStrictEqual(world.leftOver(), before);
    });

    it("leaves no file, secret or image", function () {
      world.install();
      world.run(["uninstall", "--yes"]);

      assert.deepStrictEqual(world.leftOver(), []);
    });

    it("removes both volumes", function () {
      world.install();
      const { calls } = world.run(["uninstall", "--yes"]);

      assert.deepStrictEqual(calls.filter((call) => call.startsWith("podman volume rm")), [
        `podman volume rm ${ServiceNames.PAIR.dataVolume}`,
        `podman volume rm ${ServiceNames.PAIR.socketVolume}`,
      ]);
    });
  });
});
