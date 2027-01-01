import type { Locator, Page } from "@playwright/test";
import type RunInfoDto from "../../src/run/RunInfoDto";

type RefKind = "branch" | "tag" | "commit";

/**
 * A file view (`/{owner}/{repo}/src/{branch|tag|commit}/{ref}/{path}`) with the userscript's
 * additions. The selectors mirror `app/client/userscript/src/forgejo/ForgejoSelectors.ts`.
 */
export default class FileViewPage {
  private static readonly BOX = ".non-diff-file-content:not(#readme)";
  private static readonly CODE_ROWS = `${FileViewPage.BOX} .file-view tr:has(td.lines-num span[data-line-number])`;

  public constructor(
    private readonly _page: Page,
    private readonly _run: RunInfoDto,
  ) {}

  /** Opens the file at the ref, which may hold a `/`, and waits for the userscript's buttons. */
  public async open(refKind: RefKind, ref: string, filePath: string): Promise<void> {
    const url = `${this._run.forgejoOrigin}/${this._run.user}/${this._run.repository}/src/${refKind}/${ref}/${filePath}`;
    await this._page.goto(url, { waitUntil: "domcontentloaded" });
    await this.anyButton.waitFor({ state: "attached" });
  }

  public async reload(): Promise<void> {
    await this._page.reload({ waitUntil: "domcontentloaded" });
    await this.anyButton.waitFor({ state: "attached" });
  }

  /** The file's rows that have a line number. */
  public get codeRows(): Locator {
    return this._page.locator(FileViewPage.CODE_ROWS);
  }

  /** The file's numbered rows that got no Ask button; there should be none. */
  public get rowsWithoutButton(): Locator {
    return this._page.locator(`${FileViewPage.CODE_ROWS}:not(:has(.forgejo-ask-button))`);
  }

  /** "Ask about this file" in the file's header; a file view always has it. */
  public get fileButton(): Locator {
    return this._page.locator(`${FileViewPage.BOX} .forgejo-ask-file-button`);
  }

  /** The page button of PRs and commits, which a file view doesn't have. */
  public get pageButton(): Locator {
    return this._page.locator(".forgejo-ask-pr-button");
  }

  public lineButton(line: number): Locator {
    return this.codeCell(line).locator("> .forgejo-ask-button");
  }

  /** Hovers the line first, as a user does: until then its button lets clicks through to the line number. */
  public async clickLineButton(line: number): Promise<void> {
    await this.codeCell(line).hover();
    await this.lineButton(line).click();
  }

  public codeCell(line: number): Locator {
    return this.row(line).locator("td.lines-code");
  }

  /** Forgejo's line number; a click on it puts the line into the URL. */
  public lineNumber(line: number): Locator {
    return this.row(line).locator(`span[data-line-number='${line}']`);
  }

  /** The badge's button, which reads "Ask: n open threads". */
  public get badge(): Locator {
    return this._page.locator(".forgejo-ask-badge-toggle");
  }

  private row(line: number): Locator {
    return this._page.locator(`${FileViewPage.BOX} .file-view tr:has(span[data-line-number='${line}'])`);
  }

  private get anyButton(): Locator {
    return this._page.locator(".forgejo-ask-button").first();
  }
}
