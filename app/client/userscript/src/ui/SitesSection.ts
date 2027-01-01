import type SitesForm from "../settings/SitesForm";
import type SitesViewDto from "../settings/SitesViewDto";

/**
 * The "Sites" section of the settings popup: the trusted sites, and those the script is switched off
 * on. Its buttons act at once, without Save, and the section is drawn again after each.
 */
export default class SitesSection {
  public static readonly LEGEND = "Sites";
  public static readonly SECTION_CLASS = "sites";
  public static readonly NOTE = "Removing a site also deletes its threads, on your next visit there.";
  public static readonly NONE = "No trusted sites yet.";

  public constructor(
    private readonly _document: Document,
    private readonly _form: SitesForm,
  ) {}

  public build(): HTMLFieldSetElement {
    const section = this._document.createElement("fieldset");
    section.className = SitesSection.SECTION_CLASS;
    section.tabIndex = -1;
    this.render(section);
    return section;
  }

  private render(section: HTMLFieldSetElement): void {
    const view = this._form.view();
    const legend = this._document.createElement("legend");
    legend.textContent = SitesSection.LEGEND;
    section.replaceChildren(legend);
    this.appendTrusted(section, view);
    this.appendOff(section, view);
  }

  private appendTrusted(section: HTMLFieldSetElement, view: SitesViewDto): void {
    if (view.trustedOrigins.length === 0) {
      const none = this.note(SitesSection.NONE);
      section.append(none);
      return;
    }

    const heading = this.note("Trusted:");
    const list = this._document.createElement("ul");
    for (const origin of view.trustedOrigins) {
      const remove = this.button("Remove", `Stop trusting ${origin}`);
      remove.addEventListener("click", () => this.untrust(section, origin));
      const row = this.row(origin, remove);
      list.append(row);
    }

    const note = this.note(SitesSection.NOTE);
    section.append(heading, list, note);
  }

  private appendOff(section: HTMLFieldSetElement, view: SitesViewDto): void {
    if (view.offOrigins.length > 0) {
      const heading = this.note("Switched off:");
      const list = this._document.createElement("ul");
      for (const origin of view.offOrigins) {
        const switchOn = this.button("Switch on", `Show Forgejo Ask on ${origin} again`);
        switchOn.addEventListener("click", () => this.switchOn(section, origin));
        const row = this.row(origin, switchOn);
        list.append(row);
      }

      section.append(heading, list);
    }

    if (!view.isOff) {
      const switchOff = this.button("Switch off on this site", `Hide Forgejo Ask on ${view.origin} and delete its threads`);
      switchOff.className = "forget";
      switchOff.addEventListener("click", () => this._form.switchOffHere());
      section.append(switchOff);
    }
  }

  private untrust(section: HTMLFieldSetElement, origin: string): void {
    this._form.untrust(origin);
    this.redraw(section);
  }

  private switchOn(section: HTMLFieldSetElement, origin: string): void {
    this._form.switchOn(origin);
    this.redraw(section);
  }

  /** The clicked button is gone, so the section takes the focus; otherwise Escape wouldn't reach the popup. */
  private redraw(section: HTMLFieldSetElement): void {
    this.render(section);
    section.focus();
  }

  private row(origin: string, button: HTMLButtonElement): HTMLLIElement {
    const row = this._document.createElement("li");
    const name = this._document.createElement("span");
    name.textContent = origin;
    row.append(name, button);
    return row;
  }

  private note(text: string): HTMLElement {
    const note = this._document.createElement("p");
    note.className = "note";
    note.textContent = text;
    return note;
  }

  private button(text: string, title: string): HTMLButtonElement {
    const button = this._document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.title = title;
    return button;
  }
}
