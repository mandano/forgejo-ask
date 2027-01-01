import assert from "node:assert";
import { describe, it } from "node:test";
import FindWorkspace from "../src/FindWorkspace";
import CreateMonorepo from "./CreateMonorepo";

describe("FindWorkspace", function () {
  const workspaces = [CreateMonorepo.SHARED, CreateMonorepo.BACKEND, CreateMonorepo.CHROME];
  const findWorkspace = new FindWorkspace(workspaces);

  it("finds a workspace by its package name", function () {
    assert.strictEqual(findWorkspace.run("@x/backend"), CreateMonorepo.BACKEND);
  });

  it("finds a workspace by its directory", function () {
    assert.strictEqual(findWorkspace.run("app/backend"), CreateMonorepo.BACKEND);
  });

  it("finds a workspace by its folder name", function () {
    assert.strictEqual(findWorkspace.run("chrome"), CreateMonorepo.CHROME);
  });

  it("throws for an unknown workspace and lists the known ones", function () {
    assert.throws(function () {
      findWorkspace.run("firefox");
    }, /No workspace "firefox"; the workspaces are @x\/shared, @x\/backend, @x\/chrome/);
  });
});
