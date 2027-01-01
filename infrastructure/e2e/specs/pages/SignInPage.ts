import type { Page } from "@playwright/test";
import type RunInfoDto from "../../src/run/RunInfoDto";

/** Forgejo's sign-in form, for specs about what only signed-in users see. */
export default class SignInPage {
  public constructor(
    private readonly _page: Page,
    private readonly _run: RunInfoDto,
  ) {}

  /** Signs in as the run's admin and waits until Forgejo has left the form. */
  public async signIn(): Promise<void> {
    await this._page.goto(`${this._run.forgejoOrigin}/user/login`, { waitUntil: "domcontentloaded" });
    await this._page.locator("#user_name").fill(this._run.user);
    await this._page.locator("#password").fill(this._run.password);
    await this._page.locator("#password").press("Enter");
    await this._page.waitForURL((url) => url.pathname !== "/user/login", { waitUntil: "domcontentloaded" });
  }
}
