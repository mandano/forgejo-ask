import type { Locator, Page } from "@playwright/test";

/** What the userscript shows on a site that isn't trusted: grey buttons, the red badge and the trust dialog. */
export default class TrustPage {
  public constructor(private readonly _page: Page) {}

  public get lockedButtons(): Locator {
    return this._page.locator(".forgejo-ask-locked");
  }

  public get badge(): Locator {
    return this._page.locator(".forgejo-ask-badge-locked button");
  }

  public get dialog(): Locator {
    return this._page.locator(".forgejo-ask-trust-host [role='dialog']");
  }

  public get trustButton(): Locator {
    return this.dialog.getByRole("button", { name: "Trust", exact: true });
  }

  public get switchOffButton(): Locator {
    return this.dialog.getByRole("button", { name: "Off on this site" });
  }

  public get cancelButton(): Locator {
    return this.dialog.getByRole("button", { name: "Cancel" });
  }

  /**
   * Clicks a grey button with the mouse. Playwright takes `aria-disabled` for disabled and would wait
   * for the button forever; `force` skips only that wait.
   */
  public async clickLocked(button: Locator): Promise<void> {
    await button.click({ force: true });
    await this.dialog.waitFor();
  }
}
