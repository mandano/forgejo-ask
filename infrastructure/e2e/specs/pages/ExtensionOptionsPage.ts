import type { Locator, Page } from "@playwright/test";

/** The extension's options page, where the user adds and removes sites. */
export default class ExtensionOptionsPage {
  public constructor(
    private readonly _page: Page,
    private readonly _extensionOrigin: string,
  ) {}

  public get status(): Locator {
    return this._page.getByRole("status");
  }

  /** The site's row, under "Your sites" or "Being removed". */
  public site(origin: string): Locator {
    return this._page.getByRole("listitem").filter({ hasText: origin });
  }

  public get leavingHeading(): Locator {
    return this._page.getByRole("heading", { name: "Being removed" });
  }

  public async open(): Promise<void> {
    await this._page.goto(`${this._extensionOrigin}/options.html`);
  }

  /** The specs' Forgejo is on 127.0.0.1, which the manifest permits already, so the browser asks nothing. */
  public async addSite(origin: string): Promise<void> {
    await this._page.getByLabel("Address of your Forgejo").fill(origin);
    await this._page.getByRole("button", { name: "Add site" }).click();
    await this.site(origin).waitFor();
  }

  public async removeSite(origin: string): Promise<void> {
    await this._page.getByRole("button", { name: `Remove ${origin}` }).click();
    await this.leavingHeading.waitFor();
  }

  /** The extension's own storage, which pages can't read. */
  public async stored(): Promise<unknown> {
    return this._page.evaluate(function () {
      return chrome.storage.local.get(null);
    });
  }

  /** How many content scripts the background has registered: 0 or 1. */
  public async registeredScripts(): Promise<number> {
    return this._page.evaluate(async function () {
      const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: ["forgejo-ask"] });
      return scripts.length;
    });
  }
}
