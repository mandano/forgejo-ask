import type AskMode from "@forgejo-ask/shared/AskMode";
import type AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import type SettingsForm from "../settings/SettingsForm";
import type SettingsInputDto from "../settings/SettingsInputDto";
import type ModalHostInterface from "./ModalHostInterface";
import type SettingsListenerInterface from "./SettingsListenerInterface";
import type SettingsModalBuilder from "./SettingsModalBuilder";
import type SettingsModalElementsDto from "./SettingsModalElementsDto";

/**
 * The settings popup. It is built only when opened and removed from the page when closed, so
 * nothing of it stays in the DOM. It only reads its fields and forwards them to `SettingsForm`.
 */
export default class SettingsModal implements SettingsListenerInterface {
  private _elements: SettingsModalElementsDto | undefined;
  private _opening = false;

  public constructor(
    private readonly _document: Document,
    private readonly _host: ModalHostInterface,
    private readonly _builder: SettingsModalBuilder,
    private readonly _form: SettingsForm,
    private readonly _modes: AskModeGuard,
  ) {}

  public get isOpen(): boolean {
    return this._elements !== undefined;
  }

  public onOpenSettings(): void {
    if (this._elements !== undefined || this._opening) {
      return;
    }

    void this.open();
  }

  public close(): void {
    this._elements?.host.remove();
    this._elements = undefined;
  }

  private async open(): Promise<void> {
    this._opening = true;
    const view = await this._form.open();
    this._opening = false;

    const mount = this._host.create();
    const elements = this._builder.build(mount, view);
    elements.form.addEventListener("submit", (event) => this.save(event));
    elements.form.addEventListener("keydown", (event) => this.onKeyDown(event));
    elements.cancel.addEventListener("click", () => this.close());
    elements.close.addEventListener("click", () => this.close());
    elements.forget?.addEventListener("click", () => this.forget());
    elements.clearRepoCache?.addEventListener("click", () => void this.clearRepoCache());
    this._document.body.append(elements.host);
    this._elements = elements;
    elements.backendUrl.focus();
  }

  private save(event: Event): void {
    event.preventDefault();
    const elements = this._elements;
    if (elements === undefined) {
      return;
    }

    const input = this.read(elements);
    const error = this._form.save(input);
    if (error === undefined) {
      this.close();
      return;
    }

    elements.error.textContent = error;
    elements.error.hidden = false;
  }

  private forget(): void {
    this._form.forgetRepo();
    this.close();
  }

  /** Keeps the popup open and shows what happened next to the button. */
  private async clearRepoCache(): Promise<void> {
    const elements = this._elements;
    if (elements?.clearRepoCache === undefined || elements.repoCacheStatus === undefined) {
      return;
    }

    const button = elements.clearRepoCache;
    const status = elements.repoCacheStatus;
    button.disabled = true;
    status.textContent = "Clearing…";
    const text = await this._form.clearRepoCache();
    status.textContent = text ?? "";
    button.disabled = false;
  }

  private onKeyDown(event: KeyboardEvent): void {
    // Typing in the popup must not trigger Forgejo's keyboard shortcuts.
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      this.close();
    }
  }

  private read(elements: SettingsModalElementsDto): SettingsInputDto {
    const input: SettingsInputDto = {
      backendUrl: elements.backendUrl.value,
      secret: elements.secret.value,
      showPageButton: elements.showPageButton.checked,
      showFileButtons: elements.showFileButtons.checked,
      lineButtonsAtEnd: elements.lineButtonsAtEnd.checked,
    };
    const defaultMode = this.mode(elements.defaultMode);
    if (defaultMode !== undefined) {
      input.defaultMode = defaultMode;
    }

    const repoMode = this.mode(elements.repoMode);
    if (repoMode !== undefined) {
      input.repoMode = repoMode;
    }

    const defaultModel = elements.defaultModel.value;
    if (defaultModel !== "") {
      input.defaultModel = defaultModel;
    }

    const repoModel = elements.repoModel?.value ?? "";
    if (repoModel !== "") {
      input.repoModel = repoModel;
    }

    const localRepoId = elements.localRepo?.value ?? "";
    if (localRepoId !== "") {
      input.localRepoId = localRepoId;
    }

    if (elements.keepRepoCache !== undefined) {
      input.keepRepoCache = elements.keepRepoCache.checked;
    }

    return input;
  }

  private mode(select: HTMLSelectElement | undefined): AskMode | undefined {
    return select === undefined ? undefined : this._modes.check(select.value);
  }
}
