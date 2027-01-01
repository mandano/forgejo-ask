import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import InlineRenderer from "../../src/ui/InlineRenderer";
import CreateInlineParser from "../markdown/CreateInlineParser";

describe("InlineRenderer", function () {
  function renderInto(text: string): HTMLElement {
    const { document } = parseHTML("<html><body></body></html>");
    const parser = new CreateInlineParser().run();
    const renderer = new InlineRenderer(document, parser);
    const container = document.createElement("p");
    const nodes = renderer.render(text);
    container.append(...nodes);
    return container;
  }

  function render(text: string): string {
    return renderInto(text).innerHTML;
  }

  function renderLink(text: string): Element {
    const link = renderInto(text).querySelector("a");
    if (link === null) {
      assert.fail("a link should be rendered");
    }

    return link;
  }

  it("renders code, strong and emphasis", function () {
    assert.strictEqual(render("`a` **b** *c*"), "<code>a</code> <strong>b</strong> <em>c</em>");
  });

  it("renders a link with its URL and label", function () {
    const link = renderLink("[docs](https://example.org/)");

    assert.deepStrictEqual([link.getAttribute("href"), link.textContent], ["https://example.org/", "docs"]);
  });

  it("opens links in a new tab without a referrer", function () {
    const link = renderLink("[docs](https://example.org/)");

    assert.deepStrictEqual([link.getAttribute("target"), link.getAttribute("rel")], ["_blank", "noopener noreferrer nofollow"]);
  });

  it("escapes markup in plain text", function () {
    assert.strictEqual(render("<b>x</b>"), "&lt;b&gt;x&lt;/b&gt;");
  });

  it("escapes markup in a code span", function () {
    assert.strictEqual(render("`<b>`"), "<code>&lt;b&gt;</code>");
  });
});
