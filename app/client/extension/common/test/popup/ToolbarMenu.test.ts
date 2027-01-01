import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { parseHTML } from "linkedom";
import ExtensionMenu from "../../src/platform/ExtensionMenu";
import ActiveTab from "../../src/popup/ActiveTab";
import ToolbarMenu from "../../src/popup/ToolbarMenu";
import Messages from "../browser/Messages";
import Tabs from "../browser/Tabs";

describe("ToolbarMenu", function () {
  let document: Document;
  let steps: string[];

  beforeEach(function () {
    document = parseHTML("<!DOCTYPE html><html><head></head><body></body></html>").document;
    steps = [];
  });

  function show(page?: Messages): void {
    const options = {
      openOptionsPage: async function (): Promise<void> {
        steps.push("options");
      },
    };
    const tab = new ActiveTab(new Tabs(page));
    new ToolbarMenu(document, tab, options, () => steps.push("closed")).show();
  }

  function forgejoPage(): Messages {
    const messages = new Messages();
    const menu = new ExtensionMenu(messages);
    menu.addSettings(() => steps.push("settings"));
    menu.addOpenThreads(() => steps.push("threads"));
    return messages;
  }

  async function click(text: string): Promise<void> {
    const button = [...document.querySelectorAll("button")].find((candidate) => candidate.textContent === text);
    if (button === undefined) {
      assert.fail(`no button ${text}`);
    }

    button.click();
    await new Promise((resolve) => setImmediate(resolve));
  }

  it("opens the settings in the page and closes", async function () {
    const page = forgejoPage();
    show(page);

    await click("Settings");

    assert.deepStrictEqual(steps, ["settings", "closed"]);
  });

  it("opens the open threads in the page and closes", async function () {
    const page = forgejoPage();
    show(page);

    await click("Open threads");

    assert.deepStrictEqual(steps, ["threads", "closed"]);
  });

  it("opens the options page and closes", async function () {
    show();

    await click("Manage sites");

    assert.deepStrictEqual(steps, ["options", "closed"]);
  });

  it("explains itself on a page the extension doesn't run on", async function () {
    show();

    await click("Settings");

    const hint = document.querySelector("p")?.textContent;
    assert.strictEqual(hint, ToolbarMenu.NOT_HERE);
  });

  it("stays open on a page the extension doesn't run on", async function () {
    show();

    await click("Settings");

    assert.deepStrictEqual(steps, []);
  });
});
