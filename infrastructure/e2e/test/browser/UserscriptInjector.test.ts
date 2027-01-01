import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import GmSettingsInitScript from "../../src/browser/GmSettingsInitScript";
import MatchPattern from "../../src/browser/MatchPattern";
import UserscriptHeader from "../../src/browser/UserscriptHeader";
import UserscriptInitScript from "../../src/browser/UserscriptInitScript";
import UserscriptInjector from "../../src/browser/UserscriptInjector";
import CreateTemporaryDirectory from "../CreateTemporaryDirectory";
import CreateInjectedFiles from "./CreateInjectedFiles";
import InitScriptTarget from "./InitScriptTarget";

describe("UserscriptInjector", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createInjectedFiles = new CreateInjectedFiles(createTemporaryDirectory);
  const userscriptScript = new UserscriptInitScript(new UserscriptHeader(), new MatchPattern());
  const origin = "http://127.0.0.1:3100";
  const settings = { backendUrl: "http://127.0.0.1:8788", secret: "run-secret" };

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("adds the shims, the settings and the userscript, in this order", async function () {
    const files = createInjectedFiles.run(origin);
    const target = new InitScriptTarget();
    const injector = new UserscriptInjector(new GmSettingsInitScript(), userscriptScript, files.shims);

    await injector.inject(target, files.userscript, origin, settings);

    const markers = ["/* shims */", "__gm:secret", "/* userscript */"];
    const order = target.scripts.map((script) => markers.findIndex((marker) => script.includes(marker)));
    assert.deepStrictEqual(order, [0, 1, 2]);
  });

  it("leaves the settings out when there are none to preset", async function () {
    const files = createInjectedFiles.run(origin);
    const target = new InitScriptTarget();
    const injector = new UserscriptInjector(new GmSettingsInitScript(), userscriptScript, files.shims);

    await injector.inject(target, files.userscript, origin, undefined);

    assert.strictEqual(target.scripts.some((script) => script.includes("__gm:")), false);
  });
});
