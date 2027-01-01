import { expect, type Page } from "@playwright/test";
import type AnchoringPullRequestDto from "../src/forgejo/AnchoringPullRequestDto";
import type PushPullRequestHead from "../src/forgejo/PushPullRequestHead";
import FakeAnswer from "../src/model/FakeAnswer";
import type RunInfoDto from "../src/run/RunInfoDto";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

/**
 * The steps of the anchoring spec. `src/Counter.ts` is new in the PR. In its first version, line 5
 * is `this._count += 1;` and line 10 `this._count = 0;` in `reset()`. The second version adds three
 * lines on top and drops `reset()`, so line 5's thread belongs on line 8 and line 10's is orphaned.
 */
export default class AnchoringScenario {
  public static readonly KEPT_LINE = 5;
  public static readonly MOVED_LINE = 8;
  public static readonly GONE_LINE = 10;
  public static readonly ANSWER = new FakeAnswer().text;

  public readonly files: PullRequestFilesPage;
  public readonly panel: AskPanelPage;

  public constructor(
    page: Page,
    run: RunInfoDto,
    private readonly _pullRequest: AnchoringPullRequestDto,
    private readonly _pushHead: PushPullRequestHead,
  ) {
    this.files = new PullRequestFilesPage(page, run, _pullRequest.number);
    this.panel = new AskPanelPage(page);
  }

  /** Puts the PR back at its first version, opens it and asks about lines 5 and 10. */
  public async askAboutBothLines(label: string): Promise<void> {
    await this._pushHead.run(this._pullRequest, this._pullRequest.firstCommit);
    await this.files.open("split");
    await this.ask(AnchoringScenario.KEPT_LINE, `Why count up by one? (${label})`);
    await expect(this.files.badge).toHaveText("Ask: 1 open thread");
    // The open panel covers the Ask buttons of the lines below it.
    await this.panel.minimizeButton.click();
    await this.ask(AnchoringScenario.GONE_LINE, `Why reset to zero? (${label})`);
    // A thread is stored once its answer is done, so the count is the sign both can survive a reload.
    await expect(this.files.badge).toHaveText("Ask: 2 open threads");
  }

  /** Force-pushes the second version and reloads: the relocation runs on page load. */
  public async showSecondVersion(): Promise<void> {
    await this._pushHead.run(this._pullRequest, this._pullRequest.secondCommit);
    await this.files.reload();
  }

  public async showFirstVersion(): Promise<void> {
    await this._pushHead.run(this._pullRequest, this._pullRequest.firstCommit);
    await this.files.reload();
  }

  /**
   * Opens the thread that moved to line 8. The buttons appear before the threads are relocated, which
   * runs after the page start and fetches the diff, so a click in between would open a new thread on
   * line 8. On the CI runner's single vCPU that gap was long enough to fail the spec. The mark shows
   * the relocation is done.
   */
  public async openMovedThread(): Promise<void> {
    const button = this.files.lineButton(AnchoringScenario.MOVED_LINE);
    await expect(button).toHaveClass(/forgejo-ask-has-thread/);
    await button.click();
  }

  /** Opens the orphaned thread through the badge's list. */
  public async openOrphan(): Promise<void> {
    await this.files.badge.click();
    await this.files.orphanedEntries.first().click();
    await expect(this.panel.root).toBeVisible();
  }

  private async ask(line: number, question: string): Promise<void> {
    await this.files.lineButton(line).click();
    await this.panel.ask(question);
    await expect(this.panel.root).toContainText(question);
    await expect(this.panel.lastAnswer).toHaveText(AnchoringScenario.ANSWER);
    await expect(this.panel.sendButton).toBeEnabled();
  }
}
