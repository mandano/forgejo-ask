import type TransportRequestDto from "../backend/TransportRequestDto";
import type RequestFormatter from "./RequestFormatter";

/**
 * Creates the collapsed "Show request" under a question. The panel is redrawn with every piece of an
 * answer, so a request keeps its element, which stays expanded and isn't built again. The text, which
 * may hold a large diff, is filled in when it is first expanded.
 */
export default class RequestDetails {
  public static readonly SUMMARY = "Show request";

  private readonly _elements = new WeakMap<TransportRequestDto, HTMLElement>();

  public constructor(
    private readonly _document: Document,
    private readonly _formatter: RequestFormatter,
  ) {}

  public render(request: TransportRequestDto): HTMLElement {
    const existing = this._elements.get(request);
    if (existing !== undefined) {
      return existing;
    }

    const element = this.create(request);
    this._elements.set(request, element);
    return element;
  }

  private create(request: TransportRequestDto): HTMLElement {
    const details = this._document.createElement("details");
    details.className = "forgejo-ask-request";
    const summary = this._document.createElement("summary");
    summary.textContent = RequestDetails.SUMMARY;
    const text = this._document.createElement("pre");
    details.append(summary, text);
    details.addEventListener("toggle", () => this.fill(text, request));
    return details;
  }

  private fill(text: HTMLElement, request: TransportRequestDto): void {
    if (text.textContent === "") {
      text.textContent = this._formatter.format(request);
    }
  }
}
