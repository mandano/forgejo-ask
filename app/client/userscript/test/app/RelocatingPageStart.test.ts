import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import RelocatingPageStart from "../../src/app/RelocatingPageStart";
import PageStart from "../ui/PageStart";
import ThreadRelocation from "./ThreadRelocation";

describe("RelocatingPageStart", function () {
  const { document } = parseHTML('<div class="non-diff-file-content"></div>');

  function fileRoot(): Element {
    const root = document.querySelector(".non-diff-file-content");
    if (root === null) {
      assert.fail("fixture has no file box");
    }
    return root;
  }

  it("starts the page on its root", function () {
    const pageStart = new PageStart();
    const start = new RelocatingPageStart(pageStart, new ThreadRelocation());
    const root = fileRoot();

    start.start(root);

    assert.strictEqual(pageStart.roots.length === 1 && pageStart.roots[0] === root, true);
  });

  it("relocates the threads once started", function () {
    const relocation = new ThreadRelocation();
    const start = new RelocatingPageStart(new PageStart(), relocation);
    const root = fileRoot();

    start.start(root);

    assert.strictEqual(relocation.runs, 1);
  });

  it("relocates nothing before it is started", function () {
    const relocation = new ThreadRelocation();

    new RelocatingPageStart(new PageStart(), relocation);

    assert.strictEqual(relocation.runs, 0);
  });
});
