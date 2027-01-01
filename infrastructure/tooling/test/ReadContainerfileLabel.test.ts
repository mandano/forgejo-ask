import assert from "node:assert";
import { describe, it } from "node:test";
import ReadContainerfileLabel from "./ReadContainerfileLabel";

describe("ReadContainerfileLabel", function () {
  const read = new ReadContainerfileLabel();

  it("reads the value of the named label", function () {
    const value = read.run("FROM node:26\nLABEL version=\"3\"\n", "version");

    assert.strictEqual(value, "3");
  });

  it("returns undefined when the label is missing", function () {
    const value = read.run("FROM node:26\nLABEL maintainer=\"someone\"\n", "version");

    assert.strictEqual(value, undefined);
  });
});
