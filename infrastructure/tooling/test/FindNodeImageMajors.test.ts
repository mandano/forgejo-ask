import assert from "node:assert";
import { describe, it } from "node:test";
import FindNodeImageMajors from "./FindNodeImageMajors";

describe("FindNodeImageMajors", function () {
  const find = new FindNodeImageMajors();

  it("finds a short official image tag", function () {
    const majors = find.run("FROM docker.io/library/node:26-slim AS build");

    assert.deepStrictEqual(majors, [26]);
  });

  it("finds a patch-pinned image tag", function () {
    const majors = find.run("      image: docker.io/library/node:26.15.1-bookworm");

    assert.deepStrictEqual(majors, [26]);
  });

  it("finds a runner image named after Node", function () {
    const majors = find.run("      image: runner-node-tools:24.11.0");

    assert.deepStrictEqual(majors, [24]);
  });

  it("finds an image inside a quoted script", function () {
    const majors = find.run("\"podman run --rm docker.io/library/node:26.15.1-bookworm\"");

    assert.deepStrictEqual(majors, [26]);
  });

  it("finds every image in a text", function () {
    const majors = find.run("FROM node:26-slim AS build\nFROM node:24-slim\n");

    assert.deepStrictEqual(majors, [26, 24]);
  });

  it("ignores a script name with a colon", function () {
    const majors = find.run("\"build:backend\": \"esbuild --target=node26\"");

    assert.deepStrictEqual(majors, []);
  });
});
