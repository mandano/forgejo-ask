import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import CheckOwnCodeOnly from "../src/CheckOwnCodeOnly";
import CreateManifests from "../src/CreateManifests";
import JsonObject from "../src/JsonObject";
import ListPackageImports from "../src/ListPackageImports";
import ReadLockedPackages from "../src/ReadLockedPackages";
import StageBackendPackage from "../src/StageBackendPackage";
import CreateRepository from "./CreateRepository";

describe("StageBackendPackage", function () {
  const createRepository = new CreateRepository();
  const bundle = '// src/main.ts\nimport OpenAI from "openai";\nnew OpenAI();\n';

  afterEach(function () {
    createRepository.remove();
  });

  function stage(mainBundle: string): string {
    const root = createRepository.run(mainBundle);
    const target = path.join(root, "app/backend/package");
    fs.mkdirSync(target);
    fs.writeFileSync(path.join(target, "stale.txt"), "from an earlier run");
    new StageBackendPackage(root, new ReadLockedPackages(), new ListPackageImports(), new CheckOwnCodeOnly(), new CreateManifests()).run(target);
    return target;
  }

  function readJson(target: string, name: string): Record<string, unknown> {
    const text = fs.readFileSync(path.join(target, name), "utf8");
    return JsonObject.parse(text, name);
  }

  it("writes exactly the published files", function () {
    const target = stage(bundle);
    const files = fs.readdirSync(target, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());

    assert.deepStrictEqual(files.map((entry) => path.relative(target, path.join(entry.parentPath, entry.name))).sort(), [
      "LICENSE",
      "LICENSE-EXCEPTION.md",
      "README.md",
      "app/backend/dist/bridges.mjs",
      "app/backend/dist/gateway.mjs",
      "app/backend/dist/gatewayProbe.mjs",
      "app/backend/dist/main.mjs",
      "app/backend/dist/trial.mjs",
      "app/backend/dist/units.mjs",
      "app/backend/service/Containerfile",
      "app/backend/service/forgejo-ask.sh",
      "app/backend/service/trial.sh",
      "npm-shrinkwrap.json",
      "package.json",
    ]);
  });

  it("uses the backend's version", function () {
    assert.strictEqual(readJson(stage(bundle), "package.json").version, "1.2.3");
  });

  it("isn't private, unlike the workspace", function () {
    assert.ok(!("private" in readJson(stage(bundle), "package.json")));
  });

  it("locks no dev tool", function () {
    const { packages } = readJson(stage(bundle), "npm-shrinkwrap.json");

    assert.ok(JsonObject.is(packages) && !("node_modules/tsx" in packages));
  });

  it("refuses a bundle with an npm package's code", function () {
    assert.throws(() => stage(`${bundle}// ../../node_modules/openai/index.mjs\n`), /contains code of an npm package/);
  });
});
