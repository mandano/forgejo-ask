import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { afterEach, before, beforeEach, describe, it } from "node:test";
import BuildExtension from "@forgejo-ask/extension/build/BuildExtension";
import BuildInstructions from "../../src/sign/BuildInstructions";
import SourceArchive from "../../src/sign/SourceArchive";
import CreateSourceRepository from "./CreateSourceRepository";
import ListSourceArchive from "./ListSourceArchive";

describe("SourceArchive", function () {
  let names: string[];

  before(function () {
    names = new ListSourceArchive().run();
  });

  it("holds the build instructions", function () {
    assert.ok(names.includes("BUILD.md"));
  });

  it("holds the manifest of every workspace, which npm ci needs", function () {
    const manifests = names.filter((name) => name.endsWith("package.json")).sort();

    assert.deepStrictEqual(manifests, [
      "app/backend/package.json",
      "app/client/extension/chrome/package.json",
      "app/client/extension/common/package.json",
      "app/client/extension/firefox/package.json",
      "app/client/userscript/package.json",
      "app/shared/package.json",
      "package.json",
    ]);
  });

  it("holds the licence files, which the build copies into the extension", function () {
    const missing = BuildExtension.LICENCE_FILES.filter((name) => !names.includes(name));

    assert.deepStrictEqual(missing, []);
  });

  it("holds nothing of the repository that the extension isn't built from", function () {
    const foreign = names.filter((name) => /^(infrastructure|\.|PLAN|app\/backend\/src)/.test(name) && ![".npmrc", ".nvmrc"].includes(name));

    assert.deepStrictEqual(foreign, []);
  });
});

describe("SourceArchive.requireCommitted", function () {
  let folder: string;
  let archive: SourceArchive;

  beforeEach(function () {
    folder = new CreateSourceRepository().run();
    archive = new SourceArchive(folder, new BuildInstructions());
  });

  afterEach(function () {
    fs.rmSync(folder, { recursive: true, force: true });
  });

  it("accepts a committed state", function () {
    assert.doesNotThrow(function () {
      archive.requireCommitted();
    });
  });

  it("refuses an uncommitted lockfile, which changes the tools of the build", function () {
    fs.writeFileSync(path.join(folder, "package-lock.json"), "{ }\n");

    assert.throws(function () {
      archive.requireCommitted();
    }, /Commit these changes first[^]*package-lock\.json/);
  });

  it("ignores files the archive doesn't hold", function () {
    fs.writeFileSync(path.join(folder, "notes.txt"), "x\n");

    assert.doesNotThrow(function () {
      archive.requireCommitted();
    });
  });
});
