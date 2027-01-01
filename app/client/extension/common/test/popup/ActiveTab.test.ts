import assert from "node:assert";
import { describe, it } from "node:test";
import ExtensionMenu from "../../src/platform/ExtensionMenu";
import ActiveTab from "../../src/popup/ActiveTab";
import Messages from "../browser/Messages";
import Tabs from "../browser/Tabs";

describe("ActiveTab", function () {
  it("reports that the page took the command", async function () {
    const messages = new Messages();
    new ExtensionMenu(messages).addSettings(function () {});
    const tab = new ActiveTab(new Tabs(messages));

    assert.strictEqual(await tab.send("open-settings"), true);
  });

  it("reports a page the extension doesn't run on", async function () {
    const tab = new ActiveTab(new Tabs());

    assert.strictEqual(await tab.send("open-settings"), false);
  });

  it("reports a page that didn't answer", async function () {
    const tab = new ActiveTab(new Tabs(new Messages()));

    assert.strictEqual(await tab.send("open-settings"), false);
  });

  it("reports a window without an active tab", async function () {
    const tabs = new Tabs(new Messages());
    tabs.active = [];
    const tab = new ActiveTab(tabs);

    assert.strictEqual(await tab.send("open-settings"), false);
  });
});
