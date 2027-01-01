import assert from "node:assert";
import { describe, it } from "node:test";
import AppContextLoader from "userscript/context/AppContextLoader";
import CreateAppRuntime from "userscript/test/context/CreateAppRuntime";
import ValueStore from "userscript/test/settings/ValueStore";
import ExtensionMenu from "../../src/platform/ExtensionMenu";
import ExtensionPlatform from "../../src/platform/ExtensionPlatform";
import Messages from "../browser/Messages";
import OpenTransport from "../relay/OpenTransport";

describe("ExtensionPlatform", function () {
  it("lets the userscript's code offer its popups in the toolbar menu", function () {
    const messages = new Messages();
    const platform = new ExtensionPlatform(new ValueStore(), new OpenTransport(), new ExtensionMenu(messages));
    const runtime = new CreateAppRuntime().run({ platform });
    const context = new AppContextLoader(runtime).load();

    context.start();

    assert.strictEqual(messages.deliver("open-threads"), true);
  });
});
