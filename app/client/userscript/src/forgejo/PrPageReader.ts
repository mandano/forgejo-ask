import ForgejoSelectors from "./ForgejoSelectors";
import type PrMetadataDto from "./PrMetadataDto";

/**
 * Reads the title and the description from a PR's conversation page. The API would need a token on
 * instances that require sign-in, while the page accepts the reviewer's session.
 */
export default class PrPageReader {
  public read(page: Document): PrMetadataDto {
    return {
      title: this.title(page),
      description: this.description(page),
    };
  }

  /** The heading's text without the `#17` Forgejo appends to it. */
  private title(page: Document): string {
    const heading = page.querySelector(ForgejoSelectors.PR_TITLE);
    if (heading === null) {
      return "";
    }

    const number = heading.querySelector(ForgejoSelectors.PR_TITLE_NUMBER);
    const parts: string[] = [];
    for (const child of heading.childNodes) {
      if (child !== number) {
        parts.push(child.textContent ?? "");
      }
    }

    return parts.join("").replace(/\s+/g, " ").trim();
  }

  private description(page: Document): string {
    const raw = page.querySelector(ForgejoSelectors.PR_DESCRIPTION);
    return raw === null ? "" : (raw.textContent ?? "");
  }
}
