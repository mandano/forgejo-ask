import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import BuildInstructions from "../../src/sign/BuildInstructions";

describe("BuildInstructions", function () {
  const instructions = new BuildInstructions().run("1.2.3");
  const root = path.join(import.meta.dirname, "../../../../../..");
  const manifest = fs.readFileSync(path.join(root, "package.json"), "utf8");

  it("builds the signed version", function () {
    assert.ok(instructions.includes("FORGEJO_ASK_EXTENSION_VERSION=1.2.3 npm run build:firefox-extension"));
  });

  it("names the image the project builds in", function () {
    const [, image] = /(docker\.io\/library\/node:\S+?)["\s]/.exec(manifest) ?? [];
    if (image === undefined) {
      assert.fail("package.json should name the image");
    }

    assert.ok(instructions.includes(image));
  });

  it("names the npm version the project pins", function () {
    const [, npm] = /"npm": "([^"]+)"/.exec(manifest) ?? [];
    if (npm === undefined) {
      assert.fail("package.json should pin npm");
    }

    assert.ok(instructions.includes(`npm ${npm}`));
  });
});
