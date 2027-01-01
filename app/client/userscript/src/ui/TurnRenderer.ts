import type MarkdownRenderer from "./MarkdownRenderer";
import type PanelTurnDto from "./PanelTurnDto";
import type RequestDetails from "./RequestDetails";
import type ToolCallList from "./ToolCallList";

/** Creates the element for one turn: an answer shows its tool calls and its Markdown, a question stays plain text, with its request below. */
export default class TurnRenderer {
  public constructor(
    private readonly _document: Document,
    private readonly _markdown: MarkdownRenderer,
    private readonly _tools: ToolCallList,
    private readonly _requests: RequestDetails,
  ) {}

  public render(turn: PanelTurnDto): HTMLElement {
    const element = this._document.createElement("div");
    element.className = `forgejo-ask-turn forgejo-ask-${turn.role}`;
    if (turn.role === "user") {
      element.textContent = turn.text;
      if (turn.request !== undefined) {
        const request = this._requests.render(turn.request);
        element.append(request);
      }

      return element;
    }

    if (turn.tools !== undefined && turn.tools.length > 0) {
      const tools = this._tools.render(turn.tools);
      element.append(tools);
    }

    const blocks = this._markdown.render(turn.text);
    element.classList.add("forgejo-ask-markdown");
    element.append(...blocks);
    return element;
  }
}
