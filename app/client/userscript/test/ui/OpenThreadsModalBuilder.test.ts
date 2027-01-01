import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import OpenThreadsModalBuilder from "../../src/ui/OpenThreadsModalBuilder";
import type OpenThreadsModalElementsDto from "../../src/ui/OpenThreadsModalElementsDto";
import type OpenThreadsViewDto from "../../src/ui/OpenThreadsViewDto";

// The builder returns linkedom nodes: assert on texts and comparisons, never on the nodes (a failing diff can run out of memory).
describe("OpenThreadsModalBuilder", function () {
  const view: OpenThreadsViewDto = {
    count: 2,
    groups: [
      {
        title: "spike/demo · PR #1",
        rows: [
          { key: "k1", label: "a.ts · line 3 (new)", url: "/spike/demo/pulls/1/files", meta: "1 question · last change 2026-12-21 10:00" },
          { key: "k2", label: "Whole pull request", url: "/spike/demo/pulls/1/files", meta: "2 questions · last change 2026-12-20 10:00" },
        ],
      },
    ],
  };

  function build(shown: OpenThreadsViewDto, confirming = false): { root: HTMLElement; elements: OpenThreadsModalElementsDto } {
    const { document } = parseHTML("<html><body></body></html>");
    const root = document.createElement("div");
    const elements = new OpenThreadsModalBuilder(document).build(root, shown, confirming);
    return { root, elements };
  }

  function texts(root: HTMLElement, selector: string): (string | null)[] {
    const found: (string | null)[] = [];
    for (const element of root.querySelectorAll(selector)) {
      found.push(element.textContent);
    }

    return found;
  }

  it("titles each group with its page", function () {
    const { root } = build(view);

    assert.deepStrictEqual(texts(root, "legend"), ["spike/demo · PR #1"]);
  });

  it("links each row to its page", function () {
    const { root } = build(view);

    const links: (string | null)[] = [];
    for (const link of root.querySelectorAll("a")) {
      links.push(`${link.textContent} -> ${link.getAttribute("href")}`);
    }
    assert.deepStrictEqual(links, ["a.ts · line 3 (new) -> /spike/demo/pulls/1/files", "Whole pull request -> /spike/demo/pulls/1/files"]);
  });

  it("shows each row's questions and last change", function () {
    const { root } = build(view);

    assert.deepStrictEqual(texts(root, ".meta"), ["1 question · last change 2026-12-21 10:00", "2 questions · last change 2026-12-20 10:00"]);
  });

  it("gives each row a Resolve button with its key", function () {
    const { elements } = build(view);

    const keys = elements.resolves.map((resolve) => `${resolve.key}:${resolve.button.textContent}`);
    assert.deepStrictEqual(keys, ["k1:Resolve", "k2:Resolve"]);
  });

  it("offers Clear all and Close", function () {
    const { root } = build(view);

    assert.deepStrictEqual(texts(root, ".actions button"), ["Clear all", "Close"]);
  });

  it("asks before clearing, with the number of threads", function () {
    const { root } = build(view, true);

    assert.deepStrictEqual(texts(root, ".actions > *"), ["Delete all 2 threads and their backend sessions?", "Cancel", "Delete all"]);
  });

  it("says so when there are no threads", function () {
    const { root } = build({ groups: [], count: 0 });

    assert.ok(texts(root, "p").includes(OpenThreadsModalBuilder.EMPTY));
  });

  it("offers only Close without threads", function () {
    const { root, elements } = build({ groups: [], count: 0 }, true);

    assert.deepStrictEqual([texts(root, ".actions button"), elements.clearAll === undefined], [["Close"], true]);
  });

  it("labels the dialog", function () {
    const { elements } = build(view);

    assert.strictEqual(elements.dialog.getAttribute("aria-label"), OpenThreadsModalBuilder.TITLE);
  });
});
