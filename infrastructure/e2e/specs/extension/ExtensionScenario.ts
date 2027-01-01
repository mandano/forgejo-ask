import { expect, type Page } from "@playwright/test";
import FakeAnswer from "../../src/model/FakeAnswer";
import type RunInfoDto from "../../src/run/RunInfoDto";
import AskPanelPage from "../pages/AskPanelPage";
import type ExtensionOptionsPage from "../pages/ExtensionOptionsPage";
import type ExtensionSettingsPopupPage from "../pages/ExtensionSettingsPopupPage";
import PullRequestFilesPage from "../pages/PullRequestFilesPage";

/** The steps the extension's specs share, from an empty browser profile to an answer. */
export default class ExtensionScenario {
  // Line 3 on the new side is the fixture's added `const trimmed = name.trim();`.
  private static readonly LINE = 3;

  public readonly panel: AskPanelPage;
  public readonly files: PullRequestFilesPage;

  public constructor(
    private readonly _page: Page,
    private readonly _run: RunInfoDto,
    pullRequest: number,
  ) {
    this.panel = new AskPanelPage(_page);
    this.files = new PullRequestFilesPage(_page, _run, pullRequest);
  }

  /** Adds the run's Forgejo on the options page and enters the backend's settings on the PR's page, as a new user would. */
  public async setUp(options: ExtensionOptionsPage, settings: ExtensionSettingsPopupPage): Promise<void> {
    await options.open();
    await options.addSite(this._run.forgejoOrigin);
    // The background registers the script after the site shows up in the list.
    await expect.poll(() => options.registeredScripts()).toBe(1);
    await this._page.bringToFront();
    await this.files.open("split");
    await settings.open();
    await settings.save(this._run.backendUrl, this._run.secret);
    await this.files.reload();
  }

  public async openPanel(): Promise<void> {
    await this.files.lineButton(ExtensionScenario.LINE).click();
  }

  /** Asks and waits for the whole answer. */
  public async ask(question: string): Promise<void> {
    await this.panel.ask(question);
    const answer = new FakeAnswer().text;
    // Claude Code has to start first in `checkout` mode.
    await expect(this.panel.lastAnswer).toContainText(answer, { timeout: 45_000 });
    await expect(this.panel.sendButton).toBeEnabled();
  }
}
