import type { Locator, Page } from "@playwright/test";

type MenuEntry = "Settings" | "Open threads" | "Manage sites";

/**
 * The menu below the extension's toolbar button. Playwright can't click the browser's toolbar, so the
 * menu's page is opened in a tab, and its entries are clicked while the target page is the active tab,
 * as it is below a real menu.
 */
export default class ExtensionToolbarMenuPage {
  public constructor(
    private readonly _tab: Page,
    private readonly _target: Page,
    private readonly _extensionOrigin: string,
  ) {}

  public get hint(): Locator {
    return this._tab.getByRole("status");
  }

  /** The menu closes itself once the page took the command, so each choice opens it again. */
  public async choose(entry: MenuEntry): Promise<void> {
    const tab = this._tab.isClosed() ? await this._target.context().newPage() : this._tab;
    await tab.goto(`${this._extensionOrigin}/popup.html`);
    const button = tab.getByRole("button", { name: entry });
    await button.waitFor();
    await this._target.bringToFront();
    // A click by Playwright would need the menu's tab in front.
    await button.dispatchEvent("click");
  }
}
