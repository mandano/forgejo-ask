import assert from "node:assert";
import { describe, it } from "node:test";
import type ToolCallDto from "@forgejo-ask/shared/ToolCallDto";
import { parseHTML } from "linkedom";
import ToolCallLabel from "../../src/ui/ToolCallLabel";
import ToolCallList from "../../src/ui/ToolCallList";
import DispatchClick from "./DispatchClick";

describe("ToolCallList", function () {
  const click = new DispatchClick();

  function setup(): ToolCallList {
    const { document } = parseHTML("<html><body></body></html>");
    return new ToolCallList(document, new ToolCallLabel());
  }

  function clickSummary(details: HTMLElement): void {
    const summary = details.querySelector("summary");
    if (summary === null) {
      assert.fail("the list should have a summary");
    }
    click.run(summary);
  }

  it("lists the calls below their count", function () {
    const details = setup().render([{ name: "Read", target: "a.ts" }]);

    assert.strictEqual(details.innerHTML, "<summary>1 tool call</summary><ul><li>Read a.ts</li></ul>");
  });

  it("shows a pattern as text, not as HTML", function () {
    const details = setup().render([{ name: "Grep", target: "<img src=x>" }]);

    assert.strictEqual(details.querySelectorAll("img").length, 0);
  });

  it("marks a denied call", function () {
    const details = setup().render([{ name: "Read", target: "../.env", denied: true }]);

    assert.strictEqual(details.querySelectorAll("li.forgejo-ask-tool-denied").length, 1);
  });

  it("starts collapsed", function () {
    const details = setup().render([{ name: "Read", target: "a.ts" }]);

    assert.strictEqual(details.hasAttribute("open"), false);
  });

  it("expands on a click", function () {
    const details = setup().render([{ name: "Read", target: "a.ts" }]);

    clickSummary(details);

    assert.strictEqual(details.hasAttribute("open"), true);
  });

  it("collapses on a second click", function () {
    const details = setup().render([{ name: "Read", target: "a.ts" }]);
    clickSummary(details);

    clickSummary(details);

    assert.strictEqual(details.hasAttribute("open"), false);
  });

  it("stays expanded when the answer is drawn again with another call", function () {
    const list = setup();
    const calls: ToolCallDto[] = [{ name: "Read", target: "a.ts" }];
    clickSummary(list.render(calls));
    calls.push({ name: "Read", target: "b.ts" });

    const redrawn = list.render(calls);

    assert.strictEqual(redrawn.hasAttribute("open"), true);
  });

  it("leaves another answer's list collapsed", function () {
    const list = setup();
    clickSummary(list.render([{ name: "Read", target: "a.ts" }]));

    const other = list.render([{ name: "Read", target: "a.ts" }]);

    assert.strictEqual(other.hasAttribute("open"), false);
  });
});
