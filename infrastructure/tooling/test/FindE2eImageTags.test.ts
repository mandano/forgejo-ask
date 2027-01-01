import assert from "node:assert";
import { describe, it } from "node:test";
import FindE2eImageTags from "./FindE2eImageTags";

describe("FindE2eImageTags", function () {
  const find = new FindE2eImageTags();

  it("finds the tag of a local image reference", function () {
    const tags = find.run("podman run --rm localhost/forgejo-ask-e2e:1");

    assert.deepStrictEqual(tags, ["1"]);
  });

  it("finds the tag of a reference in the job image registry", function () {
    const tags = find.run("image: ${{ vars.JOB_IMAGE_REGISTRY }}/forgejo-ask/forgejo-ask-e2e:2");

    assert.deepStrictEqual(tags, ["2"]);
  });

  it("finds every reference in a text", function () {
    const tags = find.run("--tag forgejo-ask-e2e:2 .\n      image: forgejo-ask-e2e:3\n");

    assert.deepStrictEqual(tags, ["2", "3"]);
  });

  it("ignores other images", function () {
    const tags = find.run("docker.io/library/node:26.15.1-bookworm");

    assert.deepStrictEqual(tags, []);
  });
});
