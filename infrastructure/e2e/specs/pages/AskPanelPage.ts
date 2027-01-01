import type { Locator, Page } from "@playwright/test";

/** The userscript's private Q&A panel. */
export default class AskPanelPage {
  private static readonly TEXTS_KEY = "__e2eAnswerTexts";

  public constructor(private readonly _page: Page) {}

  public get root(): Locator {
    return this._page.locator(".forgejo-ask-panel");
  }

  public get answers(): Locator {
    return this.root.locator(".forgejo-ask-assistant");
  }

  public get lastAnswer(): Locator {
    return this.answers.last();
  }

  /** The heading of the last answer's tool calls; a click expands the list. */
  public get toolSummary(): Locator {
    return this.lastAnswer.locator(".forgejo-ask-tools > summary");
  }

  /** The last answer's tool calls, one element each. */
  public get toolCalls(): Locator {
    return this.lastAnswer.locator(".forgejo-ask-tools li");
  }

  /** "Show request" under the last question; a click expands it. */
  public get requestSummary(): Locator {
    return this.root.locator(".forgejo-ask-user").last().locator(".forgejo-ask-request > summary");
  }

  /** The last question's request, as "Show request" shows it. */
  public get requestText(): Locator {
    return this.root.locator(".forgejo-ask-user").last().locator(".forgejo-ask-request > pre");
  }

  public get resolveButton(): Locator {
    return this.root.getByRole("button", { name: "Resolve (delete thread)" });
  }

  /** Collapses the panel to its header; shown as "Restore" once minimized. */
  public get minimizeButton(): Locator {
    return this.root.getByRole("button", { name: "Minimize" });
  }

  /** Moves the panel above its line. */
  public get moveAboveButton(): Locator {
    return this.root.getByRole("button", { name: "Move above the line" });
  }

  /** Moves the panel back below its line. */
  public get moveBelowButton(): Locator {
    return this.root.getByRole("button", { name: "Move below the line" });
  }

  /** Shows a minimized panel in full again. */
  public get restoreButton(): Locator {
    return this.root.getByRole("button", { name: "Restore" });
  }

  /** What the thread is about: "Whole pull request", or a file and line. */
  public get title(): Locator {
    return this.root.locator(".forgejo-ask-title");
  }

  /** "Promote to comment"; shown only on a line thread with an answer. */
  public get promoteButton(): Locator {
    return this.root.getByRole("button", { name: "Promote to comment" });
  }

  /** The panel's Ask button; disabled while an answer streams in. */
  public get sendButton(): Locator {
    return this.root.getByRole("button", { name: "Ask", exact: true });
  }

  /** The panel's status line, which shows an error such as an unreachable backend. */
  public get status(): Locator {
    return this.root.locator(".forgejo-ask-status");
  }

  /** What the agent may see for this thread; hidden once a question was asked. */
  public get modeSelect(): Locator {
    return this.root.locator(".forgejo-ask-mode-select").first();
  }

  /** The question field. */
  public get input(): Locator {
    return this.root.locator(".forgejo-ask-input");
  }

  /** Types the question and sends it with the panel's Ask button. */
  public async ask(question: string): Promise<void> {
    await this.input.fill(question);
    await this.sendButton.click();
  }

  /**
   * Records every text the last answer shows from now on, in the page, so a spec can tell a
   * streamed answer (several growing texts) from one that arrives at once.
   */
  public async recordAnswerTexts(): Promise<void> {
    await this._page.evaluate(function (key: string) {
      const texts: string[] = [];
      Reflect.set(window, key, texts);
      const observer = new MutationObserver(function () {
        const answers = document.querySelectorAll(".forgejo-ask-panel .forgejo-ask-assistant");
        const last = answers.item(answers.length - 1);
        const text = last === null ? "" : (last.textContent ?? "");
        if (text !== "" && texts.at(-1) !== text) {
          texts.push(text);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }, AskPanelPage.TEXTS_KEY);
  }

  public async answerTexts(): Promise<string[]> {
    return this._page.evaluate(function (key: string) {
      const texts: unknown = Reflect.get(window, key);
      return Array.isArray(texts) ? texts.map(String) : [];
    }, AskPanelPage.TEXTS_KEY);
  }
}
