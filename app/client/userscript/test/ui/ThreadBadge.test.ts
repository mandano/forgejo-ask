import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import type AskTargetDto from "../../src/request/AskTargetDto";
import AskTargetLabel from "../../src/ui/AskTargetLabel";
import PageProfiles from "../../src/ui/PageProfiles";
import type BadgeListenerInterface from "../../src/ui/BadgeListenerInterface";
import ThreadBadge from "../../src/ui/ThreadBadge";
import DispatchClick from "./DispatchClick";
import OpenThreadsListener from "./OpenThreadsListener";

class BadgeListener implements BadgeListenerInterface {
  public readonly opened: AskTargetDto[] = [];

  public onOpenThread(target: AskTargetDto): void {
    this.opened.push(target);
  }
}

describe("ThreadBadge", function () {
  const target = { filePath: "a.ts", line: { side: "right" as const, number: 3 } };

  function setup(): { document: Document; badge: ThreadBadge; listener: BadgeListener } {
    const { document } = parseHTML("<!DOCTYPE html><html><body></body></html>");
    const badge = new ThreadBadge(document, new AskTargetLabel(PageProfiles.PR));
    const listener = new BadgeListener();
    badge.listen(listener);
    return { document, badge, listener };
  }

  function root(document: Document): Element {
    const element = document.querySelector(".forgejo-ask-badge");
    if (element === null) {
      assert.fail("badge should be in the body");
    }
    return element;
  }

  it("is hidden without threads", function () {
    const { document, badge } = setup();

    badge.update([]);

    assert.strictEqual(root(document).hasAttribute("hidden"), true);
  });

  it("shows the count", function () {
    const { document, badge } = setup();

    badge.update([target, { filePath: "b.ts" }]);

    assert.strictEqual(root(document).querySelector(".forgejo-ask-badge-toggle")?.textContent, "Ask: 2 open threads");
  });

  it("lists orphans last, under their own heading", function () {
    const { document, badge } = setup();
    const orphan = { filePath: "b.ts", line: { side: "right" as const, number: 9 }, orphaned: true };

    badge.update([orphan, target]);

    const texts: (string | null)[] = [];
    for (const entry of root(document).querySelectorAll(".forgejo-ask-badge-list > li")) {
      texts.push(entry.textContent);
    }
    assert.deepStrictEqual(texts, [
      "a.ts · line 3 (new)",
      "Orphaned: line not found",
      "b.ts · line 9 (new) · line no longer in the diff",
      ThreadBadge.ALL_LABEL,
    ]);
  });

  it("ends the list with the entry for every page's threads", function () {
    const { document, badge } = setup();

    badge.update([target]);

    const last = root(document).querySelector(".forgejo-ask-badge-list > li:last-child");
    if (last === null) {
      assert.fail("list should have entries");
    }
    assert.strictEqual(last.className, ThreadBadge.ALL_CLASS);
  });

  it("opens every page's threads and hides its list", function () {
    const { document, badge } = setup();
    const all = new OpenThreadsListener();
    badge.listenAll(all);
    badge.update([target]);
    const button = root(document).querySelector(`.${ThreadBadge.ALL_CLASS} button`);
    if (button === null) {
      assert.fail("list should have the entry for every page's threads");
    }

    new DispatchClick().run(button);

    const list = root(document).querySelector(".forgejo-ask-badge-list");
    if (list === null) {
      assert.fail("badge should have a list");
    }
    assert.deepStrictEqual([all.opened, list.hasAttribute("hidden")], [1, true]);
  });

  it("shows no orphan heading without orphans", function () {
    const { document, badge } = setup();

    badge.update([target]);

    assert.strictEqual(root(document).querySelector(".forgejo-ask-badge-heading"), null);
  });

  it("counts orphans with the open threads", function () {
    const { document, badge } = setup();

    badge.update([target, { ...target, orphaned: true }]);

    const toggle = root(document).querySelector(".forgejo-ask-badge-toggle");
    if (toggle === null) {
      assert.fail("badge should have a toggle");
    }
    assert.strictEqual(toggle.textContent, "Ask: 2 open threads");
  });

  it("opens a listed thread", function () {
    const { document, badge, listener } = setup();
    badge.update([target]);
    const item = root(document).querySelector(".forgejo-ask-badge-list button");
    if (item === null) {
      assert.fail("list should have an entry");
    }

    new DispatchClick().run(item);

    assert.deepStrictEqual(listener.opened, [target]);
  });
});
