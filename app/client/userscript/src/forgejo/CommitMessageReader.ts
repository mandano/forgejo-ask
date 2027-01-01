import type CommitMessageDto from "./CommitMessageDto";
import ForgejoSelectors from "./ForgejoSelectors";

/** Reads the commit message from a commit page's header; the question still works without it. */
export default class CommitMessageReader {
  public read(page: Document): CommitMessageDto {
    return {
      title: this.title(page),
      message: this.message(page),
    };
  }

  /** The `title` attribute holds the plain text; the text may contain links to issues. */
  private title(page: Document): string {
    const summary = page.querySelector(ForgejoSelectors.COMMIT_SUMMARY);
    if (summary === null) {
      return "";
    }

    const title = summary.getAttribute("title") ?? summary.textContent ?? "";
    return title.trim();
  }

  private message(page: Document): string {
    const body = page.querySelector(ForgejoSelectors.COMMIT_BODY);
    return body === null ? "" : (body.textContent ?? "").trim();
  }
}
