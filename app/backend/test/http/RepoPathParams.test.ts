import assert from "node:assert";
import { describe, it } from "node:test";
import ReportedOriginPolicy from "../../src/http/ReportedOriginPolicy";
import RepoNamePolicy from "../../src/http/RepoNamePolicy";
import RepoPathParams from "../../src/http/RepoPathParams";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("RepoPathParams", function () {
  const codeberg = "https://codeberg.org";
  const instances = new CreateForgejoInstances().run(undefined, [{ origin: codeberg, url: codeberg }]);
  const params = new RepoPathParams(new RepoNamePolicy(), new ReportedOriginPolicy(instances.origins), instances);
  const url = "/v1/repos/spike/demo/cache?origin=https%3A%2F%2Fcodeberg.org";

  it("names the repository on the instance in the query", function () {
    const result = params.repo(new Map([["owner", "spike"], ["name", "demo"]]), url);

    assert.deepStrictEqual(result, { valid: true, repo: "https://codeberg.org/spike/demo" });
  });

  it("rejects a path without a name", function () {
    const result = params.repo(new Map([["owner", "spike"]]), url);

    assert.deepStrictEqual(result, { valid: false, error: "repo must be owner/name" });
  });

  it("rejects an invalid name", function () {
    const result = params.repo(new Map([["owner", "spike"], ["name", "-x"]]), url);

    assert.deepStrictEqual(result, { valid: false, error: "repo must be owner/name" });
  });

  it("rejects an instance that isn't allowed", function () {
    const result = params.repo(new Map([["owner", "spike"], ["name", "demo"]]), "/v1/repos/spike/demo/cache?origin=https%3A%2F%2Fevil.example");

    assert.strictEqual(result.valid, false);
  });
});
