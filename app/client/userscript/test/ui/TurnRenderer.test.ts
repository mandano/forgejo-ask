import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import RequestDetails from "../../src/ui/RequestDetails";
import RequestFormatter from "../../src/ui/RequestFormatter";
import ToolCallLabel from "../../src/ui/ToolCallLabel";
import ToolCallList from "../../src/ui/ToolCallList";
import TurnRenderer from "../../src/ui/TurnRenderer";
import CreateMarkdownRenderer from "./CreateMarkdownRenderer";

describe("TurnRenderer", function () {
  function setup(): TurnRenderer {
    const { document } = parseHTML("<html><body></body></html>");
    const markdown = new CreateMarkdownRenderer().run(document);
    return new TurnRenderer(document, markdown, new ToolCallList(document, new ToolCallLabel()), new RequestDetails(document, new RequestFormatter()));
  }

  it("renders an answer's Markdown", function () {
    const element = setup().render({ role: "assistant", text: "**yes**" });

    assert.strictEqual(element.innerHTML, "<p><strong>yes</strong></p>");
  });

  it("marks an answer as Markdown", function () {
    const element = setup().render({ role: "assistant", text: "a" });

    assert.strictEqual(element.className, "forgejo-ask-turn forgejo-ask-assistant forgejo-ask-markdown");
  });

  it("keeps a question as plain text", function () {
    const element = setup().render({ role: "user", text: "**why**?" });

    assert.deepStrictEqual([element.className, element.innerHTML], ["forgejo-ask-turn forgejo-ask-user", "**why**?"]);
  });

  it("shows an answer's tool calls above its text", function () {
    const element = setup().render({ role: "assistant", text: "a", tools: [{ name: "Read", target: "a.ts" }] });

    assert.deepStrictEqual(Array.from(element.children, (child) => child.localName), ["details", "p"]);
  });

  it("shows no list for an empty one", function () {
    const element = setup().render({ role: "assistant", text: "a", tools: [] });

    assert.strictEqual(element.innerHTML, "<p>a</p>");
  });

  it("shows a question's request below its text", function () {
    const request = { method: "POST" as const, url: "http://127.0.0.1:8787/v1/questions", headers: {}, body: "{}" };

    const element = setup().render({ role: "user", text: "why?", request });

    assert.strictEqual(element.innerHTML, 'why?<details class="forgejo-ask-request"><summary>Show request</summary><pre></pre></details>');
  });
});
