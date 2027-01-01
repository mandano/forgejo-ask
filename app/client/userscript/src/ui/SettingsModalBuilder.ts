import type LocalRepoDto from "@forgejo-ask/shared/LocalRepoDto";
import type RepoSettingsViewDto from "../settings/RepoSettingsViewDto";
import type SettingsViewDto from "../settings/SettingsViewDto";
import type FieldHelpBuilder from "./FieldHelpBuilder";
import type FieldHelpDto from "./FieldHelpDto";
import type ModalMountDto from "./ModalMountDto";
import type ModelChoiceDto from "./ModelChoiceDto";
import type ModeOptionDto from "./ModeOptionDto";
import SettingsHelp from "./SettingsHelp";
import type SettingsModalElementsDto from "./SettingsModalElementsDto";
import SettingsStyles from "./SettingsStyles";
import type SitesSection from "./SitesSection";

type RepoCacheElements = Pick<SettingsModalElementsDto, "keepRepoCache" | "clearRepoCache" | "repoCacheStatus">;
type RepoElements = Pick<SettingsModalElementsDto, "repoMode" | "repoModel" | "localRepo" | "forget"> & RepoCacheElements;

/** Creates the settings popup's markup from a view, as text only; `SettingsModal` wires it. */
export default class SettingsModalBuilder {
  public constructor(
    private readonly _document: Document,
    private readonly _help: FieldHelpBuilder,
    private readonly _sites: SitesSection,
  ) {}

  public build(mount: ModalMountDto, view: SettingsViewDto): SettingsModalElementsDto {
    const style = this._document.createElement("style");
    style.textContent = SettingsStyles.CSS;
    const backdrop = this.element("div", "backdrop");
    const form = this._document.createElement("form");
    form.className = "dialog";
    form.setAttribute("role", "dialog");
    form.setAttribute("aria-modal", "true");
    form.setAttribute("aria-label", "Forgejo Ask settings");
    const heading = this.element("h2", "");
    heading.textContent = "Forgejo Ask settings";
    const close = this.button("×", "button");
    close.className = "close";
    close.title = "Close";
    close.setAttribute("aria-label", "Close");
    const header = this.element("div", "header");
    header.append(heading, close);

    const backendUrl = this.input("url", view.backendUrl);
    const secret = this.input("password", "");
    secret.placeholder = view.secretSet ? "Set. Leave empty to keep it." : "Not set yet";
    secret.autocomplete = "off";
    const defaultMode = this.modeSelect(view.modes, view.defaultMode, view.unsetModeLabel);
    const global = this.fieldset("All repositories");
    const urlField = this.field("Backend URL", backendUrl, SettingsHelp.BACKEND_URL);
    const secretField = this.field("Shared secret (FORGEJO_ASK_SECRET in the backend's .env)", secret, SettingsHelp.SECRET);
    const modeField = this.field("Default mode of a new thread", defaultMode, SettingsHelp.DEFAULT_MODE);
    const defaultModel = this.modelSelect(view.models, view.defaultModel, view.unsetModelLabel);
    const modelField = this.field("Default model of a new thread", defaultModel, SettingsHelp.DEFAULT_MODEL);
    global.append(urlField, secretField, modeField, modelField);
    const buttons = this.fieldset("Buttons on the page");
    const showPageButton = this.checkbox(view.showPageButton);
    const pageButtonField = this.checkField("Show the \"Ask about PR\" button", showPageButton, SettingsHelp.PAGE_BUTTON);
    const showFileButtons = this.checkbox(view.showFileButtons);
    const fileButtonsField = this.checkField("Show the \"Ask about file\" buttons", showFileButtons, SettingsHelp.FILE_BUTTONS);
    const lineButtonsAtEnd = this.checkbox(view.lineButtonsAtEnd);
    const atEndField = this.checkField("Put the Ask button at the right end of the line", lineButtonsAtEnd, SettingsHelp.LINE_BUTTONS_AT_END);
    buttons.append(pageButtonField, fileButtonsField, atEndField);
    form.append(header, global, buttons);

    const repo = view.repo === undefined ? {} : this.repoSection(form, view.repo, view.modes, view.models);

    const sites = this._sites.build();
    form.append(sites);

    const error = this.element("div", "error");
    error.hidden = true;
    const actions = this.element("div", "actions");
    const cancel = this.button("Cancel", "button");
    const save = this.button("Save", "submit");
    actions.append(cancel, save);
    form.append(error, actions);

    backdrop.append(form);
    mount.root.append(style, backdrop);
    const buttonOptions = { showPageButton, showFileButtons, lineButtonsAtEnd };
    return { host: mount.host, form, backendUrl, secret, defaultMode, defaultModel, ...buttonOptions, error, cancel, close, ...repo };
  }

  private repoSection(form: HTMLFormElement, view: RepoSettingsViewDto, modes: ModeOptionDto[], models: ModelChoiceDto[]): RepoElements {
    const section = this.fieldset(`This repository: ${view.name}`);
    const repoMode = this.modeSelect(modes, view.mode, view.unsetModeLabel);
    const modeField = this.field("Mode of a new thread", repoMode, SettingsHelp.REPO_MODE);
    const repoModel = this.modelSelect(models, view.model, view.unsetModelLabel);
    const modelField = this.field("Model of a new thread", repoModel, SettingsHelp.REPO_MODEL);
    section.append(modeField, modelField);

    const note = this.element("p", "note");
    note.textContent = view.localRepoNote;
    const localRepo = view.localRepos.length > 1 ? this.localRepoSelect(view.localRepos, view.localRepoId) : undefined;
    if (localRepo !== undefined) {
      const localRepoField = this.field("Local clone to borrow git objects from", localRepo, SettingsHelp.LOCAL_REPO);
      section.append(localRepoField);
    }

    section.append(note);
    const cache = view.repoCacheNote === undefined ? {} : this.repoCacheFields(section, view.keepRepoCache, view.repoCacheNote);

    const forget = this.button("Forget settings for this repository", "button");
    forget.className = "forget";
    const forgetField = this.element("div", "field");
    forgetField.append(forget);
    this._help.append(forgetField, forget, SettingsHelp.FORGET);
    section.append(forgetField);
    form.append(section);
    return { repoMode, repoModel, localRepo, forget, ...cache };
  }

  private repoCacheFields(section: HTMLFieldSetElement, keep: boolean, noteText: string): RepoCacheElements {
    const keepRepoCache = this.checkbox(keep);
    const keepField = this.checkField("Keep the fetched code after resolving", keepRepoCache, SettingsHelp.KEEP_REPO_CACHE);
    const note = this.element("p", "note");
    note.textContent = noteText;
    keepField.append(note);

    const clearRepoCache = this.button("Clear cached code", "button");
    clearRepoCache.className = "forget";
    const clearField = this.element("div", "field");
    clearField.append(clearRepoCache);
    this._help.append(clearField, clearRepoCache, SettingsHelp.CLEAR_REPO_CACHE);
    const repoCacheStatus = this.element("p", "note");
    repoCacheStatus.setAttribute("role", "status");
    clearField.append(repoCacheStatus);

    section.append(keepField, clearField);
    return { keepRepoCache, clearRepoCache, repoCacheStatus };
  }

  private modeSelect(modes: ModeOptionDto[], selected: string | undefined, unset: string): HTMLSelectElement {
    const select = this._document.createElement("select");
    select.append(this.option("", unset, selected === undefined));
    for (const mode of modes) {
      const option = this.option(mode.mode, mode.label, mode.mode === selected);
      select.append(option);
    }

    return select;
  }

  private modelSelect(models: ModelChoiceDto[], selected: string | undefined, unset: string): HTMLSelectElement {
    const select = this._document.createElement("select");
    select.append(this.option("", unset, selected === undefined));
    for (const model of models) {
      const option = this.option(model.id, model.label, model.id === selected);
      select.append(option);
    }

    return select;
  }

  private localRepoSelect(repos: LocalRepoDto[], selected: string | undefined): HTMLSelectElement {
    const select = this._document.createElement("select");
    select.append(this.option("", "none (fetch everything from Forgejo)", selected === undefined));
    for (const repo of repos) {
      const option = this.option(repo.id, repo.label, repo.id === selected);
      select.append(option);
    }

    return select;
  }

  private option(value: string, text: string, selected: boolean): HTMLOptionElement {
    const option = this._document.createElement("option");
    option.value = value;
    option.textContent = text;
    option.selected = selected;
    return option;
  }

  private input(type: "url" | "password", value: string): HTMLInputElement {
    const input = this._document.createElement("input");
    input.type = type;
    input.value = value;
    return input;
  }

  private field(text: string, control: HTMLElement, help: FieldHelpDto): HTMLElement {
    const field = this.element("div", "field");
    const label = this._document.createElement("label");
    const caption = this._document.createElement("span");
    caption.textContent = text;
    label.append(caption, control);
    field.append(label);
    this._help.append(field, control, help);
    return field;
  }

  private checkbox(checked: boolean): HTMLInputElement {
    const box = this._document.createElement("input");
    box.type = "checkbox";
    box.checked = checked;
    return box;
  }

  /** A checkbox with its caption after it, unlike the other fields' caption above the control. */
  private checkField(text: string, box: HTMLInputElement, help: FieldHelpDto): HTMLElement {
    const label = this._document.createElement("label");
    label.className = "check";
    const caption = this._document.createElement("span");
    caption.textContent = text;
    label.append(box, caption);
    const field = this.element("div", "field");
    field.append(label);
    this._help.append(field, box, help);
    return field;
  }

  private fieldset(legendText: string): HTMLFieldSetElement {
    const fieldset = this._document.createElement("fieldset");
    const legend = this._document.createElement("legend");
    legend.textContent = legendText;
    fieldset.append(legend);
    return fieldset;
  }

  private button(text: string, type: "button" | "submit"): HTMLButtonElement {
    const button = this._document.createElement("button");
    button.type = type;
    button.textContent = text;
    return button;
  }

  private element(tag: "div" | "h2" | "p", className: string): HTMLElement {
    const element = this._document.createElement(tag);
    element.className = className;
    return element;
  }
}
