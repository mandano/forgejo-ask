import assert from "node:assert";
import { describe, it } from "node:test";
import CreateManifests from "../src/CreateManifests";

describe("CreateManifests", function () {
  const packages = { "node_modules/openai": { version: "7.1.0" }, "node_modules/b": { version: "2.0.0" } };
  const { packageJson, shrinkwrap } = new CreateManifests().run("1.2.3", { node: ">=26" }, ["openai"], packages);

  it("depends on the imported packages at their locked versions", function () {
    assert.deepStrictEqual(packageJson.dependencies, { openai: "7.1.0" });
  });

  it("lists the shrinkwrap, which npm would leave out otherwise", function () {
    assert.ok(Array.isArray(packageJson.files) && packageJson.files.includes("npm-shrinkwrap.json"));
  });

  it("locks the whole tree below the package itself", function () {
    const root = { name: "forgejo-ask", version: "1.2.3", license: "GPL-3.0-or-later", engines: { node: ">=26" }, dependencies: { openai: "7.1.0" } };

    assert.deepStrictEqual(shrinkwrap.packages, { "": root, ...packages });
  });

  it("refuses an imported package that isn't locked", function () {
    assert.throws(() => new CreateManifests().run("1.2.3", {}, ["missing"], packages), /no version for missing/);
  });
});
