import { expect, type Page, type Request, type Response } from "@playwright/test";
import FakeAnswer from "../src/model/FakeAnswer";
import type RunInfoDto from "../src/run/RunInfoDto";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

/** The steps of the checkout spec: a line question the real Claude Code answers, from a checkout of the PR head. */
export default class CheckoutScenario {
  // Line 3 on the new side is the fixture's added `const trimmed = name.trim();`.
  private static readonly LINE = 3;

  public readonly panel: AskPanelPage;
  private readonly _files: PullRequestFilesPage;

  public constructor(
    private readonly _page: Page,
    private readonly _run: RunInfoDto,
    pullRequest: number,
  ) {
    this.panel = new AskPanelPage(_page);
    this._files = new PullRequestFilesPage(_page, _run, pullRequest);
  }

  /** Picks `checkout`, asks and waits for the whole answer. Returns the request the page sent. */
  public async ask(question: string): Promise<Request> {
    await this._files.open("split");
    await this._files.lineButton(CheckoutScenario.LINE).click();
    await this.panel.modeSelect.selectOption("checkout");
    const sending = this._page.waitForRequest(`${this._run.backendUrl}/v1/questions`);
    await this.panel.ask(question);
    const request = await sending;
    const answer = new FakeAnswer().text;
    // Claude Code has to start first, which takes longer than a `diff` answer on the CI runner's single vCPU.
    await expect(this.panel.lastAnswer).toContainText(answer, { timeout: 45_000 });
    await expect(this.panel.sendButton).toBeEnabled();
    return request;
  }

  /** Resolves the thread and waits until the backend has deleted its session. Returns the status. */
  public async resolve(): Promise<number> {
    const prefix = `${this._run.backendUrl}/v1/sessions/`;
    const deleting = this._page.waitForResponse(function (response: Response) {
      return response.request().method() === "DELETE" && response.url().startsWith(prefix);
    });
    await this.panel.resolveButton.click();
    const response = await deleting;
    await expect(this.panel.root).toBeHidden();
    return response.status();
  }
}
