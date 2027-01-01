import type AskTargetDto from "../request/AskTargetDto";
import type AskTargetMatcher from "../request/AskTargetMatcher";
import type RowReaderInterface from "../forgejo/RowReaderInterface";
import type AskTargetListenerInterface from "./AskTargetListenerInterface";
import type ButtonLayoutDto from "./ButtonLayoutDto";
import type ButtonTargetDto from "./ButtonTargetDto";
import type DecoratorInterface from "./DecoratorInterface";
import type FileButtonLayoutDto from "./FileButtonLayoutDto";
import type ThreadPresenceInterface from "./ThreadPresenceInterface";

/**
 * Adds an "Ask" button to every code cell below a root, and to every file header when the layout
 * has file buttons, on a diff or a file view as its layout says. Idempotent: Forgejo replaces and
 * re-adds rows, so every call skips what already has a button.
 */
export default class AskButtons implements DecoratorInterface {
  public static readonly BUTTON_CLASS = "forgejo-ask-button";
  public static readonly FILE_BUTTON_CLASS = "forgejo-ask-file-button";
  public static readonly HAS_THREAD_CLASS = "forgejo-ask-has-thread";
  public static readonly AT_END_CLASS = "forgejo-ask-at-end";

  private readonly _targets = new WeakMap<Element, ButtonTargetDto>();
  private _listener: AskTargetListenerInterface | undefined;

  public constructor(
    private readonly _document: Document,
    private readonly _reader: RowReaderInterface,
    private readonly _layout: ButtonLayoutDto,
    private readonly _matcher: AskTargetMatcher,
    private readonly _presence: ThreadPresenceInterface,
  ) {}

  public listen(listener: AskTargetListenerInterface): void {
    this._listener = listener;
  }

  public decorate(root: Element): void {
    for (const cell of this.matching(root, this._layout.codeCell)) {
      this.decorateCell(cell);
    }

    const file = this._layout.file;
    if (file === undefined) {
      return;
    }

    for (const fileBox of this.matching(root, file.box)) {
      this.decorateFileHeader(fileBox, file);
    }
  }

  /** Updates the "has a thread" marker of every button, after a thread was saved or resolved. */
  public refresh(): void {
    const buttons = this._document.querySelectorAll(`.${AskButtons.BUTTON_CLASS}, .${AskButtons.FILE_BUTTON_CLASS}`);
    for (const button of buttons) {
      const known = this._targets.get(button);
      if (known !== undefined) {
        this.mark(button, known.target);
      }
    }
  }

  /**
   * The element a click on the target's button opens the panel next to (its code cell or file
   * header), if its row is on the page. The button alone is too small to size the panel by.
   */
  public anchorFor(target: AskTargetDto): Element | undefined {
    const buttons = this._document.querySelectorAll(`.${AskButtons.BUTTON_CLASS}, .${AskButtons.FILE_BUTTON_CLASS}`);
    for (const button of buttons) {
      const known = this._targets.get(button);
      if (known !== undefined && this._matcher.matches(known.target, target)) {
        return known.anchor;
      }
    }

    return undefined;
  }

  private matching(root: Element, selector: string): Element[] {
    const found = [...root.querySelectorAll(selector)];
    if (root.matches(selector)) {
      found.unshift(root);
    }

    return found;
  }

  private decorateCell(cell: Element): void {
    if (cell.querySelector(`:scope > .${AskButtons.BUTTON_CLASS}`) !== null) {
      return;
    }

    const target = this._reader.lineTarget(cell);
    if (target === undefined) {
      return;
    }

    const button = this.button(AskButtons.BUTTON_CLASS, "Ask", target, cell);
    button.classList.toggle(AskButtons.AT_END_CLASS, this._layout.lineButtonsAtEnd === true);
    cell.prepend(button);
  }

  private decorateFileHeader(fileBox: Element, file: FileButtonLayoutDto): void {
    const header = fileBox.querySelector(file.header);
    const actions = header?.querySelector(file.actions) ?? header;
    if (actions === null || actions === undefined || actions.querySelector(`.${AskButtons.FILE_BUTTON_CLASS}`) !== null) {
      return;
    }

    const target = this._reader.fileTarget(fileBox);
    if (target === undefined) {
      return;
    }

    const button = this.button(`ui basic tiny button ${AskButtons.FILE_BUTTON_CLASS}`, file.label, target, header ?? fileBox);
    actions.prepend(button);
  }

  private button(className: string, label: string, target: AskTargetDto, anchor: Element): Element {
    const button = this._document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.title = "Ask the agent privately. Nothing is posted to Forgejo.";
    button.addEventListener("click", (event) => this.onClick(event, target, anchor));
    this._targets.set(button, { target, anchor });
    this.mark(button, target);
    return button;
  }

  private onClick(event: Event, target: AskTargetDto, anchor: Element): void {
    event.preventDefault();
    event.stopPropagation();
    this._listener?.onAsk(target, anchor);
  }

  private mark(button: Element, target: AskTargetDto): void {
    const hasThread = this._presence.hasThread(target);
    button.classList.toggle(AskButtons.HAS_THREAD_CLASS, hasThread);
  }
}
