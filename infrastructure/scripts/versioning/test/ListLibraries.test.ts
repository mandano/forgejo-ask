import assert from "node:assert";
import { describe, it } from "node:test";
import ListLibraries from "../src/ListLibraries";
import CreateMonorepo from "./CreateMonorepo";

describe("ListLibraries", function () {
  it("returns the libraries, but not the deliverables", function () {
    const workspaces = [CreateMonorepo.SHARED, CreateMonorepo.BACKEND, CreateMonorepo.EXTENSION, CreateMonorepo.CHROME];

    const result = new ListLibraries(workspaces).run();

    assert.deepStrictEqual(result, new Set(["@x/shared", "@x/extension"]));
  });

  it("returns none when every workspace is a deliverable", function () {
    const result = new ListLibraries([CreateMonorepo.BACKEND]).run();

    assert.deepStrictEqual(result, new Set());
  });
});
