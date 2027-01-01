import assert from "node:assert";
import { describe, it } from "node:test";
import GmMenu from "../../src/gm/GmMenu";
import Gm from "./Gm";

describe("GmMenu", function () {
  function clicked(gm: Gm, name: string): void {
    const command = gm.commands.find((entry) => entry.name === name);
    if (command === undefined) {
      assert.fail(`"${name}" should be registered`);
    }

    command.onClick();
  }

  it("opens the settings from their entry", function () {
    const gm = new Gm();
    const menu = new GmMenu(gm.api().registerMenuCommand);
    let opened = 0;
    menu.addSettings(() => (opened += 1));

    clicked(gm, GmMenu.SETTINGS_COMMAND);

    assert.strictEqual(opened, 1);
  });

  it("opens the open threads from their entry", function () {
    const gm = new Gm();
    const menu = new GmMenu(gm.api().registerMenuCommand);
    let opened = 0;
    menu.addOpenThreads(() => (opened += 1));

    clicked(gm, GmMenu.OPEN_THREADS_COMMAND);

    assert.strictEqual(opened, 1);
  });
});
