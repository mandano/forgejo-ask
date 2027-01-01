import type OptionsPageApi from "../browser/OptionsPageApi";
import type MenuCommand from "../platform/MenuCommand";
import type ActiveTab from "./ActiveTab";

/** The menu below the toolbar button. The first two entries open their popup in the page, the last one the options page. */
export default class ToolbarMenu {
  public static readonly NOT_HERE =
    "Forgejo Ask isn't running on this page. Open a pull request's changed files, a commit or a file on a site you added, and reload it if you just added the site.";

  public constructor(
    private readonly _document: Document,
    private readonly _tab: ActiveTab,
    private readonly _options: OptionsPageApi,
    private readonly _close: () => void,
  ) {}

  public show(): void {
    const hint = this._document.createElement("p");
    hint.setAttribute("role", "status");
    const settings = this.button("Settings");
    settings.addEventListener("click", () => void this.send("open-settings", hint));
    const threads = this.button("Open threads");
    threads.addEventListener("click", () => void this.send("open-threads", hint));
    const sites = this.button("Manage sites");
    sites.addEventListener("click", () => void this.openOptions());
    this._document.body.append(settings, threads, sites, hint);
  }

  private async send(command: MenuCommand, hint: HTMLElement): Promise<void> {
    const taken = await this._tab.send(command);
    if (taken) {
      this._close();
      return;
    }

    hint.textContent = ToolbarMenu.NOT_HERE;
  }

  private async openOptions(): Promise<void> {
    await this._options.openOptionsPage();
    this._close();
  }

  private button(text: string): HTMLButtonElement {
    const button = this._document.createElement("button");
    button.type = "button";
    button.textContent = text;
    return button;
  }
}
