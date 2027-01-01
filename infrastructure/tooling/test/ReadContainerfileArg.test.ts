import assert from "node:assert";
import { describe, it } from "node:test";
import ReadContainerfileArg from "./ReadContainerfileArg";

describe("ReadContainerfileArg", function () {
  const read = new ReadContainerfileArg();

  it("reads the default value of the named argument", function () {
    const value = read.run("FROM node:26\nARG PLAYWRIGHT_VERSION=1.66.1\nARG FORGEJO_VERSION=15.0.14\n", "PLAYWRIGHT_VERSION");

    assert.strictEqual(value, "1.66.1");
  });

  it("doesn't read an argument whose name only starts with the given one", function () {
    const value = read.run("ARG PLAYWRIGHT_VERSION_OLD=1.0.0\n", "PLAYWRIGHT_VERSION");

    assert.strictEqual(value, undefined);
  });

  it("returns undefined for an argument without a default", function () {
    const value = read.run("ARG PLAYWRIGHT_VERSION\n", "PLAYWRIGHT_VERSION");

    assert.strictEqual(value, undefined);
  });
});
