import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import InstallWorld from "./InstallWorld";

describe("install.sh", function () {
  const answers = ["https://git.example.org/", "t0ken", "sk-key"];
  let world: InstallWorld | undefined;

  afterEach(function () {
    world?.remove();
    world = undefined;
  });

  function create(podmanVersion?: string, pasta?: string): InstallWorld {
    const created = new InstallWorld(podmanVersion, pasta);
    world = created;
    return created;
  }

  it("writes the Forgejo's address into the settings", function () {
    const installed = create();
    installed.run(answers);

    assert.match(String(installed.settings()), /^FORGEJO_ASK_ALLOWED_ORIGIN=https:\/\/git\.example\.org$/m);
  });

  it("stores the API key as a podman secret", function () {
    const installed = create();
    installed.run(answers);

    assert.strictEqual(installed.secret("ANTHROPIC_API_KEY"), "sk-key");
  });

  it("stores the Forgejo token with its site", function () {
    const installed = create();
    installed.run(answers);

    assert.strictEqual(installed.secret("FORGEJO_ASK_FORGEJO_TOKEN"), "https://git.example.org=t0ken");
  });

  it("stores no token when none was given", function () {
    const installed = create();
    installed.run(["https://git.example.org", "", "sk-key"]);

    assert.strictEqual(installed.secret("FORGEJO_ASK_FORGEJO_TOKEN"), undefined);
  });

  it("generates a shared secret of 32 bytes", function () {
    const installed = create();
    installed.run(answers);

    assert.match(String(installed.secret("FORGEJO_ASK_SECRET")), /^[0-9a-f]{64}$/);
  });

  it("puts no key on a command line", function () {
    const { calls } = create().run(answers);

    assert.doesNotMatch(calls, /t0ken|sk-key/);
  });

  it("writes no key into the home folder", function () {
    const installed = create();
    installed.run(answers);

    assert.doesNotMatch(String(installed.settings()), /t0ken|sk-key/);
  });

  it("hands the unpacked package to its own command", function () {
    const { exitCode, output } = create().run(answers);

    assert.deepStrictEqual([exitCode, output.includes("activated: activate\n")], [0, true]);
  });

  it("unpacks the package readable for the image's user", function () {
    assert.match(create().run(answers).output, /^mode 644$/m);
  });

  it("keeps existing settings and keys", function () {
    const installed = create();
    installed.writeSettings("mine\n");
    installed.storeSecret("ANTHROPIC_API_KEY", "old");
    installed.storeSecret("FORGEJO_ASK_SECRET", "shared");
    installed.run([]);

    assert.deepStrictEqual(
      [installed.settings(), installed.secret("ANTHROPIC_API_KEY"), installed.secret("FORGEJO_ASK_SECRET")],
      ["mine\n", "old", "shared"],
    );
  });

  for (const version of ["3.4.4", "4.9.2"]) {
    it(`refuses podman ${version} and changes nothing`, function () {
      const installed = create(version);
      const { exitCode } = installed.run(answers);

      assert.deepStrictEqual([exitCode, installed.stored()], [1, []]);
    });
  }

  for (const version of ["4.10.0", "5.8.2", "5.0.0-dev"]) {
    it(`accepts podman ${version}`, function () {
      assert.strictEqual(create(version).run(answers).exitCode, 0);
    });
  }

  it("names pasta when it is missing", function () {
    assert.match(create("5.4.2", "").run(answers).output, /pasta is missing/);
  });

  it("fetches the package from the latest release on GitHub", function () {
    const { calls } = create().run(answers);

    assert.match(calls, /^npm pack --loglevel=error https:\/\/github\.com\/mandano\/forgejo-ask\/releases\/latest\/download\/forgejo-ask\.tgz$/m);
  });

  it("asks the release of the fetched version for its build attestation", function () {
    const { calls } = create().run(answers);

    assert.ok(calls.includes(`/releases/download/backend@${InstallWorld.VERSION}/forgejo-ask.tgz.sigstore.json`));
  });

  it("has cosign check that the release workflow built that version from its tag", function () {
    const { calls } = create().run(answers);

    assert.match(
      calls,
      /^run .* verify-blob-attestation .* --digest [0-9a-f]{64} .* --certificate-identity https:\/\/github\.com\/mandano\/forgejo-ask\/\.github\/workflows\/release-backend\.yaml@refs\/tags\/backend@1\.2\.3 --certificate-github-workflow-repository mandano\/forgejo-ask$/m,
    );
  });

  it("stores nothing when the release workflow didn't build the package", function () {
    const installed = create();
    installed.forgeRelease();
    const { exitCode } = installed.run(answers);

    assert.deepStrictEqual([exitCode, installed.stored(), installed.temporaryFiles()], [1, [], []]);
  });

  it("stores nothing when the release has no build attestation", function () {
    const installed = create();
    installed.removeAttestation();
    const { exitCode } = installed.run(answers);

    assert.deepStrictEqual([exitCode, installed.stored(), installed.temporaryFiles()], [1, [], []]);
  });

  it("refuses a release that holds another version than its own", function () {
    const { exitCode, output } = create().run(answers, {}, ["9.9.9"]);

    assert.deepStrictEqual([exitCode, output.includes("the release of version 9.9.9 holds version 1.2.3")], [1, true]);
  });

  it("removes cosign's image again", function () {
    const { calls } = create().run(answers);

    assert.match(calls, /^rmi ghcr\.io\/sigstore\/cosign\/cosign:/m);
  });

  it("doesn't check a package from an npm registry", function () {
    const { calls } = create().run(answers, { FORGEJO_ASK_NPM_REGISTRY: "https://registry.example.org" });

    assert.doesNotMatch(calls, /verify-blob-attestation/);
  });

  it("stores no registry when none was named", function () {
    const installed = create();
    installed.run(answers);

    assert.ok(!installed.stored().includes(".config/forgejo-ask/registry"));
  });

  it("fetches the package from the npm registry that was named", function () {
    const { calls } = create().run(answers, { FORGEJO_ASK_NPM_REGISTRY: "https://registry.example.org" });

    assert.match(calls, /^npm pack --loglevel=error --registry https:\/\/registry\.example\.org\/ forgejo-ask@latest$/m);
  });

  it("stores the named registry for updates", function () {
    const installed = create();
    installed.run(answers, { FORGEJO_ASK_NPM_REGISTRY: "https://registry.example.org" });

    assert.ok(installed.stored().includes(".config/forgejo-ask/registry"));
  });

  it("refuses a registry that isn't an address", function () {
    const { output } = create().run(answers, { FORGEJO_ASK_NPM_REGISTRY: "registry.example.org" });

    assert.match(output, /FORGEJO_ASK_NPM_REGISTRY must be an http\(s\) address/);
  });

  it("refuses an address with a path", function () {
    const installed = create();
    installed.run(["https://git.example.org/owner", "", "sk-key"]);

    assert.deepStrictEqual(installed.stored(), []);
  });

  it("names the trial when systemd doesn't run", function () {
    const installed = create();
    installed.removeSystemd();

    assert.match(installed.run(answers).output, /sh install\.sh --try/);
  });

  it("refuses an unknown option", function () {
    assert.match(create().run(answers, {}, ["--help"]).output, /usage: sh install\.sh \[--try\] \[version\]/);
  });

  describe("--try", function () {
    it("hands the answers to the package's trial", function () {
      const { output } = create().run(answers, {}, ["--try"]);

      assert.match(output, /tried: https:\/\/git\.example\.org t0ken sk-key\npackage\n/);
    });

    it("works without systemd", function () {
      const installed = create();
      installed.removeSystemd();

      assert.strictEqual(installed.run(answers, {}, ["--try"]).exitCode, 0);
    });

    it("stores nothing", function () {
      const installed = create();
      installed.run(answers, {}, ["--try"]);

      assert.deepStrictEqual([installed.stored(), installed.temporaryFiles()], [[], []]);
    });

    it("asks for its own answers next to an installed backend", function () {
      const installed = create();
      installed.writeSettings("mine\n");
      installed.storeSecret("ANTHROPIC_API_KEY", "old");

      assert.match(installed.run(answers, {}, ["--try"]).output, /tried: https:\/\/git\.example\.org t0ken sk-key/);
    });

    it("puts no key on a command line", function () {
      const { calls } = create().run(answers, {}, ["--try"]);

      assert.doesNotMatch(calls, /t0ken|sk-key/);
    });

    it("needs an API key", function () {
      const { output } = create().run(["https://git.example.org", "", ""], {}, ["--try"]);

      assert.match(output, /a trial needs a Claude API key/);
    });

    it("starts no trial when the release workflow didn't build the package", function () {
      const installed = create();
      installed.forgeRelease();
      const { exitCode, output } = installed.run(answers, {}, ["--try"]);

      assert.deepStrictEqual([exitCode, output.includes("tried:"), installed.temporaryFiles()], [1, false, []]);
    });

    it("fetches the version that was named", function () {
      const { calls } = create().run(answers, {}, ["--try", "1.2.3"]);

      assert.match(calls, /releases\/download\/backend@1\.2\.3\/forgejo-ask\.tgz/);
    });
  });

  for (const [what, pattern] of [
    ["fetches the package", /^fetch\(\) \{\n.*?^\}/ms],
    ["verifies the package", /^verify_package\(\) \{\n.*?^\}/ms],
    ["uses cosign's image", /^cosign_image=.*$/m],
  ] as const) {
    it(`${what} the way forgejo-ask.sh does`, function () {
      const root = path.join(import.meta.dirname, "../../../..");
      const [installer = "", command = ""] = ["install.sh", "app/backend/src/service/forgejo-ask.sh"].map(function (name) {
        const script = fs.readFileSync(path.join(root, name), "utf8");
        const found = pattern.exec(script);
        return found === null ? "" : found[0];
      });

      assert.deepStrictEqual([command === "", command], [false, installer]);
    });
  }
});
