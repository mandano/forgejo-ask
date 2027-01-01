import assert from "node:assert";
import { describe, it } from "node:test";
import PathTemplate from "../src/PathTemplate";

describe("PathTemplate", function () {
  const template = new PathTemplate("/v1/repos/:owner/:name/capabilities");

  it("fills the parameters", function () {
    assert.strictEqual(template.fill({ owner: "spike", name: "demo" }), "/v1/repos/spike/demo/capabilities");
  });

  it("encodes a parameter value", function () {
    assert.strictEqual(template.fill({ owner: "a/b", name: "c d" }), "/v1/repos/a%2Fb/c%20d/capabilities");
  });

  it("fills a template without parameters", function () {
    assert.strictEqual(new PathTemplate("/v1/questions").fill(), "/v1/questions");
  });

  it("throws when a parameter has no value", function () {
    assert.throws(() => template.fill({ owner: "spike" }), /no value for :name/);
  });

  it("matches a path and returns its parameters", function () {
    const params = template.match("/v1/repos/spike/demo/capabilities");

    assert.deepStrictEqual(params, new Map([["owner", "spike"], ["name", "demo"]]));
  });

  it("decodes the parameters", function () {
    const params = template.match("/v1/repos/a%2Fb/demo/capabilities");

    if (params === undefined) {
      assert.fail("the path should match");
    }
    assert.strictEqual(params.get("owner"), "a/b");
  });

  it("doesn't match a path with another literal segment", function () {
    assert.strictEqual(template.match("/v2/repos/spike/demo/capabilities"), undefined);
  });

  it("doesn't match a path with more segments", function () {
    assert.strictEqual(template.match("/v1/repos/spike/demo/x/capabilities"), undefined);
  });

  it("doesn't match an empty parameter", function () {
    assert.strictEqual(template.match("/v1/repos//demo/capabilities"), undefined);
  });

  it("doesn't match a parameter that isn't valid URI encoding", function () {
    assert.strictEqual(template.match("/v1/repos/%E0%A4%A/demo/capabilities"), undefined);
  });

  it("matches what it filled", function () {
    const path = template.fill({ owner: "spike", name: "demo" });

    assert.notStrictEqual(template.match(path), undefined);
  });
});
