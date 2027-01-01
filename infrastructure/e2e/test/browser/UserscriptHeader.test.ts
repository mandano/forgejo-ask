import assert from "node:assert";
import { describe, it } from "node:test";
import UserscriptHeader from "../../src/browser/UserscriptHeader";
import CreateUserscript from "./CreateUserscript";

describe("UserscriptHeader", function () {
  const header = new UserscriptHeader();
  const createUserscript = new CreateUserscript();

  it("reads every @match line of the header, in order", function () {
    const userscript = createUserscript.run(["http://a.invalid/*/files*", "http://a.invalid/*/commit/*"], "run();");

    assert.deepStrictEqual(header.matches(userscript), ["http://a.invalid/*/files*", "http://a.invalid/*/commit/*"]);
  });

  it("ignores @match lines after the header", function () {
    const userscript = createUserscript.run(["http://a.invalid/*"], "run();");

    assert.deepStrictEqual(header.matches(userscript), ["http://a.invalid/*"]);
  });

  it("throws when the script has no header", function () {
    assert.throws(function () {
      header.matches("run();\n");
    }, /no ==UserScript== block/);
  });
});
