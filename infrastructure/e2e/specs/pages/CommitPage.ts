import type { Locator, Page } from "@playwright/test";
import type RunInfoDto from "../../src/run/RunInfoDto";

/**
 * A single commit's page (`/{owner}/{repo}/commit/{sha}`, or `/{owner}/{repo}/pulls/{n}/commits/{sha}`) with the userscript's additions. Forgejo
 * renders its diff with the same markup as a PR's "Files changed", so the selectors match
 * PullRequestFilesPage's, and they mirror `app/client/userscript/src/forgejo/ForgejoSelectors.ts`.
 */
export default class CommitPage {
  private static readonly CODE_ROWS = "#diff-file-boxes tr[data-line-type]:not([data-line-type='tag'])";

  public constructor(
    private readonly _page: Page,
    private readonly _run: RunInfoDto,
  ) {}

  /** Opens the commit, by a full or a short sha, and waits for the userscript's buttons. */
  public async open(sha: string): Promise<void> {
    const url = `${this._run.forgejoOrigin}/${this._run.user}/${this._run.repository}/commit/${sha}`;
    await this._page.goto(url, { waitUntil: "domcontentloaded" });
    await this.anyButton.waitFor({ state: "attached" });
  }

  /** Opens a PR's first commit from its "Commits" tab, and waits for the userscript's buttons. */
  public async openFromPullRequest(number: number): Promise<void> {
    const pullRequest = `/${this._run.user}/${this._run.repository}/pulls/${number}`;
    await this._page.goto(`${this._run.forgejoOrigin}${pullRequest}/commits`, { waitUntil: "domcontentloaded" });
    await this._page.locator(`a[href*="${pullRequest}/commits/"]`).first().click();
    await this.anyButton.waitFor({ state: "attached" });
  }

  /** The full sha at the end of the page's URL. */
  public get sha(): string {
    const { pathname } = new URL(this._page.url());
    return pathname.slice(pathname.lastIndexOf("/") + 1);
  }

  public async reload(): Promise<void> {
    await this._page.reload({ waitUntil: "domcontentloaded" });
    await this.anyButton.waitFor({ state: "attached" });
  }

  public get codeRows(): Locator {
    return this._page.locator(CommitPage.CODE_ROWS);
  }

  /** Code rows (not hunk headers) that got no Ask button; there should be none. */
  public get rowsWithoutButton(): Locator {
    return this._page.locator(`${CommitPage.CODE_ROWS}:not(:has(.forgejo-ask-button))`);
  }

  /** "Ask about commit", the page button; off unless ticked in the settings. */
  public get commitButton(): Locator {
    return this._page.locator(".forgejo-ask-pr-button");
  }

  /** The Ask button of a line on the new side, in split and unified view alike. */
  public lineButton(line: number): Locator {
    const row = this._page.locator(`#diff-file-boxes tr:has(td.lines-num-new[data-line-num='${line}'])`);
    return row.locator("td.lines-code:not(.lines-code-old) > .forgejo-ask-button");
  }

  /** The badge's button, which reads "Ask: n open threads". */
  public get badge(): Locator {
    return this._page.locator(".forgejo-ask-badge-toggle");
  }

  private get anyButton(): Locator {
    return this._page.locator(".forgejo-ask-button").first();
  }
}
