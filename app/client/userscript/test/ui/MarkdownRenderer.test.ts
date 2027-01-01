import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownView from "./CreateMarkdownView";

describe("MarkdownRenderer", function () {
  const views = new CreateMarkdownView();

  it("renders a heading at its level", function () {
    const view = views.run("## Summary");

    assert.strictEqual(view.innerHTML, "<h2>Summary</h2>");
  });

  it("renders paragraphs", function () {
    const view = views.run("One.\n\nTwo.");

    assert.strictEqual(view.innerHTML, "<p>One.</p><p>Two.</p>");
  });

  it("renders a code block as text", function () {
    const view = views.run("```\n<b>x</b>\n```");

    assert.strictEqual(view.innerHTML, "<pre><code>&lt;b&gt;x&lt;/b&gt;</code></pre>");
  });

  it("renders a bullet list", function () {
    const view = views.run("- a\n- b");

    assert.strictEqual(view.innerHTML, "<ul><li><p>a</p></li><li><p>b</p></li></ul>");
  });

  it("keeps the first number of a numbered list", function () {
    const view = views.run("3. c");

    assert.strictEqual(view.innerHTML, '<ol start="3"><li><p>c</p></li></ol>');
  });

  it("renders a quote", function () {
    const view = views.run("> note");

    assert.strictEqual(view.innerHTML, "<blockquote><p>note</p></blockquote>");
  });

  it("renders a rule", function () {
    const view = views.run("---");

    assert.strictEqual(view.innerHTML, "<hr>");
  });

  it("renders a table in a scroll box", function () {
    const view = views.run("| a |\n|---|\n| `1` |");

    assert.strictEqual(
      view.innerHTML,
      '<div class="forgejo-ask-table"><table><thead><tr><th>a</th></tr></thead><tbody><tr><td><code>1</code></td></tr></tbody></table></div>',
    );
  });

  it("renders HTML in the text as text", function () {
    const view = views.run("<img src=x onerror=alert(1)> **<script>x</script>**");

    assert.deepStrictEqual([view.querySelector("img") === null, view.querySelector("script") === null], [true, true]);
  });
});
