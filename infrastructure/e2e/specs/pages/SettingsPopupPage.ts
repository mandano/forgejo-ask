import type { Locator, Page } from "@playwright/test";

/**
 * The userscript's settings popup. It lives in a closed shadow root, which the GM shims force
 * open; Playwright's locators pierce open shadow roots.
 */
export default class SettingsPopupPage {
  /** `GmMenu.SETTINGS_COMMAND`, the userscript manager's menu entry. */
  private static readonly MENU_COMMAND = "Forgejo Ask: settings";

  public constructor(private readonly _page: Page) {}

  public get host(): Locator {
    return this._page.locator(".forgejo-ask-settings-host");
  }

  public get backendUrl(): Locator {
    return this.host.locator("input[type='url']");
  }

  public get secret(): Locator {
    return this.host.locator("input[type='password']");
  }

  /** "Put the Ask button at the right end of the line". */
  public get lineButtonsAtEnd(): Locator {
    return this.host.getByRole("checkbox", { name: "Put the Ask button at the right end of the line" });
  }

  /** The first select of the "This repository" section, found by its legend. */
  public get repoMode(): Locator {
    const legend = this._page.locator("legend", { hasText: /^This repository:/ });
    return this.host.locator("fieldset", { has: legend }).locator("select").first();
  }

  /** Opens the popup through the menu command the shims collected, as a click in the manager's menu would. */
  public async open(): Promise<void> {
    await this._page.evaluate(function (name: string) {
      const menu: unknown = Reflect.get(window, "__gmMenu");
      const command: unknown = typeof menu === "object" && menu !== null ? Reflect.get(menu, name) : undefined;
      if (typeof command !== "function") {
        throw new Error(`No menu command ${name}`);
      }

      command();
    }, SettingsPopupPage.MENU_COMMAND);
    await this.backendUrl.waitFor();
  }

  public async save(): Promise<void> {
    await this.host.getByRole("button", { name: "Save" }).click();
    await this.host.waitFor({ state: "detached" });
  }

  /** The "×" in the heading row. */
  public async close(): Promise<void> {
    await this.host.getByRole("button", { name: "Close", exact: true }).click();
    await this.host.waitFor({ state: "detached" });
  }

  public async forgetRepository(): Promise<void> {
    await this.host.getByRole("button", { name: "Forget settings for this repository" }).click();
    await this.host.waitFor({ state: "detached" });
  }

  /** The "Remove" button of a trusted site. */
  public removeSiteButton(origin: string): Locator {
    return this.host.locator(".sites li", { hasText: origin }).getByRole("button", { name: "Remove" });
  }

  /** The "Switch on" button of a site the userscript is switched off on. */
  public switchOnButton(origin: string): Locator {
    return this.host.locator(".sites li", { hasText: origin }).getByRole("button", { name: "Switch on" });
  }

  /** The popup's whole markup, shadow root included. */
  public async markup(): Promise<string> {
    return this.host.evaluate(function (element) {
      return element.shadowRoot === null ? element.outerHTML : element.shadowRoot.innerHTML;
    });
  }

  /** A value in the shims' GM storage, as the userscript stored it (JSON); undefined when unset. */
  public async storedValue(key: string): Promise<string | undefined> {
    const raw = await this._page.evaluate(function (name: string) {
      return sessionStorage.getItem(`__gm:${name}`);
    }, key);
    return raw === null ? undefined : raw;
  }
}
