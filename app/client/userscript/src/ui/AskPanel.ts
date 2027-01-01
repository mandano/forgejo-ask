import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type PanelElementsDto from "./PanelElementsDto";
import type PanelInterface from "./PanelInterface";
import type PanelListenerInterface from "./PanelListenerInterface";
import type PanelMinimizer from "./PanelMinimizer";
import type PanelPlacer from "./PanelPlacer";
import type PanelViewDto from "./PanelViewDto";
import type PickerChoiceDto from "./PickerChoiceDto";
import type PromoteListenerInterface from "./PromoteListenerInterface";
import type SettingsListenerInterface from "./SettingsListenerInterface";
import type TurnRenderer from "./TurnRenderer";

/**
 * The private Q&A panel. It lives in `document.body`, outside Forgejo's comment markup. Answers
 * show their Markdown through `TurnRenderer`, which builds the elements itself and never parses
 * HTML, so an answer can't inject markup into the page.
 */
export default class AskPanel implements PanelInterface {
  private _listener: PanelListenerInterface | undefined;
  private _promoteListener: PromoteListenerInterface | undefined;
  private _settingsListener: SettingsListenerInterface | undefined;

  public constructor(
    private readonly _document: Document,
    private readonly _elements: PanelElementsDto,
    private readonly _placer: PanelPlacer,
    private readonly _modes: AskModeGuard,
    private readonly _turns: TurnRenderer,
    private readonly _minimizer: PanelMinimizer,
  ) {
    this._elements.close.addEventListener("click", () => this._listener?.onClose());
    this._elements.resolve.addEventListener("click", () => this._listener?.onResolve());
    this._elements.promote.addEventListener("click", () => this._promoteListener?.onPromote());
    this._elements.settings.addEventListener("click", () => this._settingsListener?.onOpenSettings());
    this._elements.modeSelect.addEventListener("change", () => this.changeMode());
    this._elements.modelSelect.addEventListener("change", () => this.changeModel());
    this._elements.send.addEventListener("click", () => this.submit());
    this._elements.input.addEventListener("keydown", (event) => this.onKeyDown(event));
    this._document.body.append(this._elements.root);
  }

  public listen(listener: PanelListenerInterface): void {
    this._listener = listener;
  }

  public listenPromote(listener: PromoteListenerInterface): void {
    this._promoteListener = listener;
  }

  public listenSettings(listener: SettingsListenerInterface): void {
    this._settingsListener = listener;
  }

  /** Shows the panel in full, also when it was minimized. */
  public show(anchor: Element | undefined): void {
    this._elements.root.hidden = false;
    this._minimizer.expand();
    this._placer.place(anchor);
    this._elements.input.focus();
  }

  public hide(): void {
    this._elements.root.hidden = true;
  }

  public isExpanded(): boolean {
    return !this._elements.root.hidden && !this._minimizer.isMinimized;
  }

  /** Empties every element that held the thread's text, so a hidden panel keeps none of it. */
  public clear(): void {
    this._elements.title.textContent = "";
    this._elements.log.replaceChildren();
    this._elements.status.textContent = "";
    this._elements.status.hidden = true;
    this._minimizer.setActivity(false, "");
    this._elements.input.value = "";
  }

  public render(view: PanelViewDto): void {
    const turns = view.turns.map((turn) => this._turns.render(turn));
    this._elements.title.textContent = view.title;
    this._elements.log.replaceChildren(...turns);
    this._elements.log.scrollTop = this._elements.log.scrollHeight;
    this._elements.status.textContent = view.status;
    this._elements.status.hidden = view.status === "";
    this._elements.send.disabled = view.busy;
    this._minimizer.setActivity(view.busy, view.status);
    this._elements.promote.hidden = !view.canPromote;
    const modeChoices = view.mode.options.map((option) => this.choice(option.mode, option.label));
    this.renderPicker(this._elements.modeSelect, this._elements.modeLabel, modeChoices, view.mode.selected, view.mode.label);
    const modelChoices = view.model.options.map((option) => this.choice(option.id, option.label));
    this.renderPicker(this._elements.modelSelect, this._elements.modelLabel, modelChoices, view.model.selected, view.model.label);
  }

  public setInput(text: string): void {
    this._elements.input.value = text;
  }

  private choice(value: string, label: string): PickerChoiceDto {
    return { value, label };
  }

  /** A picker for two or more choices, else only the label. */
  private renderPicker(select: HTMLSelectElement, label: HTMLElement, choices: PickerChoiceDto[], selected: string | undefined, text: string): void {
    const picking = choices.length > 1;
    select.hidden = !picking;
    label.hidden = picking;
    label.textContent = text;
    if (!picking) {
      select.replaceChildren();
      return;
    }

    const options: HTMLOptionElement[] = [];
    for (const choice of choices) {
      const element = this._document.createElement("option");
      element.value = choice.value;
      element.textContent = choice.label;
      element.selected = choice.value === selected;
      options.push(element);
    }
    select.replaceChildren(...options);
  }

  private changeMode(): void {
    const mode = this._modes.check(this._elements.modeSelect.value);
    if (mode !== undefined) {
      this._listener?.onModeChange(mode);
    }
  }

  private changeModel(): void {
    const model = this._elements.modelSelect.value;
    if (model !== "") {
      this._listener?.onModelChange(model);
    }
  }

  private submit(): void {
    const question = this._elements.input.value.trim();
    if (question === "" || this._elements.send.disabled) {
      return;
    }

    this._elements.input.value = "";
    this._listener?.onSend(question);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.submit();
    } else if (event.key === "Escape") {
      this._listener?.onClose();
    }
  }
}
