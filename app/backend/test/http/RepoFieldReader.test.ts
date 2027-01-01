import assert from "node:assert";
import { describe, it } from "node:test";
import JsonFields from "../../src/http/JsonFields";
import ReportedOriginPolicy from "../../src/http/ReportedOriginPolicy";
import RepoFieldReader from "../../src/http/RepoFieldReader";
import RepoNamePolicy from "../../src/http/RepoNamePolicy";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("RepoFieldReader", function () {
  const codeberg = "https://codeberg.org";
  const instances = new CreateForgejoInstances().run(undefined, [{ origin: codeberg, url: codeberg }]);
  const reader = new RepoFieldReader(new RepoNamePolicy(), new ReportedOriginPolicy(instances.origins), instances, new JsonFields());

  it("names the repository on the reported instance", function () {
    assert.strictEqual(reader.read({ repo: "spike/demo", origin: codeberg }), "https://codeberg.org/spike/demo");
  });

  it("rejects an origin that isn't allowed", function () {
    assert.throws(() => reader.read({ repo: "spike/demo", origin: "https://evil.example" }), /origin/);
  });

  it("rejects a key in place of owner/name", function () {
    assert.throws(() => reader.read({ repo: "https://codeberg.org/spike/demo", origin: codeberg }), /repo must be owner\/name/);
  });
});
