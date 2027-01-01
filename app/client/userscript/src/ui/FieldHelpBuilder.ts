import type FieldHelpDto from "./FieldHelpDto";
import type HelpTermDto from "./HelpTermDto";

/** Creates the hint under a settings field and its "More" toggle, as text only. */
export default class FieldHelpBuilder {
  private _count = 0;

  public constructor(private readonly _document: Document) {}

  /** Appends the help to the parent and links it to the control for screen readers. */
  public append(parent: HTMLElement, control: HTMLElement, help: FieldHelpDto): void {
    this._count += 1;
    const id = `field-help-${this._count}`;
    const hint = this._document.createElement("p");
    hint.className = "hint";
    hint.id = id;
    hint.textContent = help.hint;
    control.setAttribute("aria-describedby", id);
    parent.append(hint);
    if (help.details.length > 0) {
      const details = this.details(help.details);
      parent.append(details);
    }
  }

  private details(paragraphs: (string | HelpTermDto)[]): HTMLDetailsElement {
    const details = this._document.createElement("details");
    const summary = this._document.createElement("summary");
    summary.textContent = "More";
    details.append(summary);
    for (const content of paragraphs) {
      const paragraph = this.paragraph(content);
      details.append(paragraph);
    }

    return details;
  }

  private paragraph(content: string | HelpTermDto): HTMLParagraphElement {
    const paragraph = this._document.createElement("p");
    if (typeof content === "string") {
      paragraph.textContent = content;
      return paragraph;
    }

    const term = this._document.createElement("strong");
    term.textContent = `${content.term}:`;
    paragraph.append(term, ` ${content.text}`);
    return paragraph;
  }
}
