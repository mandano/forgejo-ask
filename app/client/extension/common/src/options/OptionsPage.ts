import type SiteList from "../sites/SiteList";
import type SiteState from "../sites/SiteState";
import type SitesEditor from "./SitesEditor";

/** The options page: a field to add a site, the added sites, and the removed ones that still wait for a visit. */
export default class OptionsPage {
  public static readonly INTRO =
    "Forgejo Ask runs only on the sites you add here. On these sites it sends your questions, and the code they are about, to your local backend.";
  public static readonly ADDED_NOTE = "Reload pages of the site that are already open.";
  public static readonly LEAVING_NOTE =
    "Forgejo Ask no longer works on these sites. When you next open a pull request's changed files, a commit or a file there, its threads are deleted and the browser's permission is given back.";
  private static readonly STATE_LABELS: Record<SiteState, string> = {
    trusted: "",
    off: "switched off there",
    untrusted: "not trusted, asks on the page",
  };

  private readonly _status: HTMLElement;
  private readonly _lists: HTMLElement;

  public constructor(
    private readonly _document: Document,
    private readonly _sites: SiteList,
    private readonly _editor: SitesEditor,
  ) {
    this._status = this.text("p", "");
    this._status.setAttribute("role", "status");
    this._lists = this._document.createElement("section");
  }

  public show(): void {
    const heading = this.text("h1", "Forgejo Ask: sites");
    const intro = this.text("p", OptionsPage.INTRO);
    const form = this.form();
    this._document.body.append(heading, intro, form, this._status, this._lists);
    // A visit in another tab may have finished a removal.
    this._document.addEventListener("visibilitychange", () => this.render());
    this.render();
  }

  private form(): HTMLFormElement {
    const form = this._document.createElement("form");
    const label = this.text("label", "Address of your Forgejo ");
    const address = this._document.createElement("input");
    address.type = "url";
    address.required = true;
    address.placeholder = "https://codeberg.org";
    label.append(address);
    const add = this.text("button", "Add site");
    form.append(label, add);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.add(address);
    });
    return form;
  }

  private async add(address: HTMLInputElement): Promise<void> {
    const error = await this._editor.add(address.value);
    this._status.textContent = error ?? OptionsPage.ADDED_NOTE;
    if (error === undefined) {
      address.value = "";
    }

    this.render();
  }

  private async remove(origin: string): Promise<void> {
    const error = await this._editor.remove(origin);
    this._status.textContent = error ?? "";
    this.render();
  }

  private render(): void {
    this._lists.replaceChildren();
    const added = this._sites.added;
    if (added.length === 0) {
      const none = this.text("p", "No sites yet.");
      this._lists.append(none);
    } else {
      const rows = added.map((origin) => this.addedRow(origin));
      this.appendList("Your sites", rows);
    }

    const leaving = this._sites.leaving;
    if (leaving.length > 0) {
      const rows = leaving.map((origin) => this.text("li", origin));
      this.appendList("Being removed", rows);
      const note = this.text("p", OptionsPage.LEAVING_NOTE);
      this._lists.append(note);
    }
  }

  private appendList(title: string, rows: HTMLElement[]): void {
    const heading = this.text("h2", title);
    const list = this._document.createElement("ul");
    list.append(...rows);
    this._lists.append(heading, list);
  }

  private addedRow(origin: string): HTMLElement {
    const row = this._document.createElement("li");
    const name = this.text("span", origin);
    const siteState = this._sites.state(origin);
    const state = this.text("small", OptionsPage.STATE_LABELS[siteState]);
    const remove = this.text("button", "Remove");
    remove.setAttribute("aria-label", `Remove ${origin}`);
    remove.addEventListener("click", () => void this.remove(origin));
    row.append(name, state, remove);
    return row;
  }

  private text(tag: string, text: string): HTMLElement {
    const element = this._document.createElement(tag);
    element.textContent = text;
    return element;
  }
}
