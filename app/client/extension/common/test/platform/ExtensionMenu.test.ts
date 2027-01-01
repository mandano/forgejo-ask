import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import ExtensionMenu from "../../src/platform/ExtensionMenu";
import Messages from "../browser/Messages";

describe("ExtensionMenu", function () {
  let messages: Messages;
  let opened: string[];

  beforeEach(function () {
    messages = new Messages();
    opened = [];
    const menu = new ExtensionMenu(messages);
    menu.addSettings(() => opened.push("settings"));
    menu.addOpenThreads(() => opened.push("threads"));
  });

  it("opens the settings", function () {
    messages.deliver("open-settings");

    assert.deepStrictEqual(opened, ["settings"]);
  });

  it("opens the open threads", function () {
    messages.deliver("open-threads");

    assert.deepStrictEqual(opened, ["threads"]);
  });

  it("confirms a command it took", function () {
    assert.strictEqual(messages.deliver("open-settings"), true);
  });

  it("doesn't answer an unknown message", function () {
    assert.strictEqual(messages.deliver("something-else"), undefined);
  });
});
