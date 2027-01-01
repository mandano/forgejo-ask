import { parseHTML } from "linkedom";
import CreateMarkdownRenderer from "./CreateMarkdownRenderer";

/** Renders Markdown into a fresh container and returns it, for tests that query the result. */
export default class CreateMarkdownView {
  public run(markdown: string): HTMLElement {
    const { document } = parseHTML("<html><body></body></html>");
    const renderer = new CreateMarkdownRenderer().run(document);
    const container = document.createElement("div");
    const elements = renderer.render(markdown);
    container.append(...elements);
    return container;
  }
}
