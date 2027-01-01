import type { Locator, Page } from "@playwright/test";
import type RunInfoDto from "../../src/run/RunInfoDto";

type DiffStyle = "split" | "unified";

/**
 * A PR's "Files changed" page with the userscript's additions. The Forgejo selectors here mirror
 * `app/client/userscript/src/forgejo/ForgejoSelectors.ts`; a Forgejo upgrade that breaks them there breaks
 * the specs too, which is the point.
 */
export default class PullRequestFilesPage {
  private static readonly CODE_ROW = "tr[data-line-type]:not([data-line-type='tag'])";
  private static readonly CODE_ROWS = `#diff-file-boxes ${PullRequestFilesPage.CODE_ROW}`;
  private static readonly FILE_BOXES = "#diff-file-boxes .diff-file-box[data-new-filename]";

  public constructor(
    private readonly _page: Page,
    private readonly _run: RunInfoDto,
    private readonly _pullRequest: number,
  ) {}

  /** Opens the page in the style and waits for the userscript's buttons. Never waits for "networkidle": Forgejo's pages don't settle. */
  public async open(style: DiffStyle): Promise<void> {
    const url = `${this._run.forgejoOrigin}/${this._run.user}/${this._run.repository}/pulls/${this._pullRequest}/files?style=${style}`;
    await this._page.goto(url, { waitUntil: "domcontentloaded" });
    await this.anyButton.waitFor({ state: "attached" });
  }

  public async reload(): Promise<void> {
    await this._page.reload({ waitUntil: "domcontentloaded" });
    await this.anyButton.waitFor({ state: "attached" });
  }

  /** Code rows (not hunk headers) that got no Ask button; there should be none. */
  public get rowsWithoutButton(): Locator {
    return this._page.locator(`${PullRequestFilesPage.CODE_ROWS}:not(:has(.forgejo-ask-button))`);
  }

  public get codeRows(): Locator {
    return this._page.locator(PullRequestFilesPage.CODE_ROWS);
  }

  /** The "Ask about file" buttons in the file headers; off unless ticked in the settings. */
  public get fileButtons(): Locator {
    return this._page.locator(`${PullRequestFilesPage.FILE_BOXES} .forgejo-ask-file-button`);
  }

  /** The "Ask about PR" button above the files; off unless ticked in the settings. */
  public get pageButton(): Locator {
    return this._page.locator(".forgejo-ask-pr-button");
  }

  public get fileBoxes(): Locator {
    return this._page.locator(PullRequestFilesPage.FILE_BOXES);
  }

  /** The Ask button of a line on the new side, in split and unified view alike. */
  public lineButton(line: number): Locator {
    const row = this._page.locator(`#diff-file-boxes tr:has(td.lines-num-new[data-line-num='${line}'])`);
    return row.locator("td.lines-code:not(.lines-code-old) > .forgejo-ask-button");
  }

  /** The code cell of a line on the new side. */
  public codeCell(line: number): Locator {
    const row = this._page.locator(`#diff-file-boxes tr:has(td.lines-num-new[data-line-num='${line}'])`);
    return row.locator("td.lines-code:not(.lines-code-old)");
  }

  /** Forgejo's own "+" comment button of a line on the new side; only signed-in users get it. */
  public commentButton(line: number): Locator {
    const row = this._page.locator(`#diff-file-boxes tr:has(td.lines-num-new[data-line-num='${line}'])`);
    return row.locator("button.add-code-comment[data-side='right']");
  }

  /** Forgejo's comment form below a line on the new side; loaded from the server after a click on "+". */
  public commentForm(line: number): Locator {
    const row = this._page.locator(`#diff-file-boxes tr:has(td.lines-num-new[data-line-num='${line}']) + tr.add-comment`);
    return row.locator(".add-comment-right form");
  }

  /** The comment form's text box. */
  public commentText(line: number): Locator {
    return this.commentForm(line).locator("textarea[name='content']");
  }

  /** "Cancel" of a new comment form, which removes it. */
  public commentCancelButton(line: number): Locator {
    return this.commentForm(line).getByRole("button", { name: "Cancel" });
  }

  /** One file's box, by its path on the new side. */
  public fileBox(filePath: string): Locator {
    return this._page.locator(`#diff-file-boxes .diff-file-box[data-new-filename='${filePath}']`);
  }

  public codeRowsIn(filePath: string): Locator {
    return this.fileBox(filePath).locator(PullRequestFilesPage.CODE_ROW);
  }

  /** The file's code rows that got no Ask button; there should be none. */
  public rowsWithoutButtonIn(filePath: string): Locator {
    return this.fileBox(filePath).locator(`${PullRequestFilesPage.CODE_ROW}:not(:has(.forgejo-ask-button))`);
  }

  /** The Ask button in the file's header. */
  public fileButton(filePath: string): Locator {
    return this.fileBox(filePath).locator(".forgejo-ask-file-button");
  }

  /** The Ask button of a line on the new side of one file. */
  public fileLineButton(filePath: string, line: number): Locator {
    const row = this.fileBox(filePath).locator(`tr:has(td.lines-num-new[data-line-num='${line}'])`);
    return row.locator("td.lines-code:not(.lines-code-old) > .forgejo-ask-button");
  }

  /** The code cell of a line on the new side of one file. */
  public fileCodeCell(filePath: string, line: number): Locator {
    const row = this.fileBox(filePath).locator(`tr:has(td.lines-num-new[data-line-num='${line}'])`);
    return row.locator("td.lines-code:not(.lines-code-old)");
  }

  /** "Show more files", when the PR has more files than MAX_GIT_DIFF_FILES. */
  public get showMoreButton(): Locator {
    return this._page.locator("#diff-show-more-files");
  }

  /** "Load diff" of a file longer than MAX_GIT_DIFF_LINES. */
  public loadDiffButton(filePath: string): Locator {
    return this.fileBox(filePath).locator("a.diff-load-button");
  }

  /** "Ask about PR", for questions about the whole pull request. */
  public get pullRequestButton(): Locator {
    return this._page.locator(".forgejo-ask-pr-button");
  }

  /** The badge's button, which reads "Ask: n open threads". */
  public get badge(): Locator {
    return this._page.locator(".forgejo-ask-badge-toggle");
  }

  /** The badge list's "Orphaned: line not found" heading, shown above threads whose line is gone. */
  public get orphanedHeading(): Locator {
    return this._page.locator(".forgejo-ask-badge-list .forgejo-ask-badge-heading");
  }

  /** The badge list's entries for orphaned threads; open the list with the badge first. */
  public get orphanedEntries(): Locator {
    return this._page.locator(".forgejo-ask-badge-heading ~ li:not(.forgejo-ask-badge-all) > button");
  }

  private get anyButton(): Locator {
    return this._page.locator(".forgejo-ask-button").first();
  }
}
