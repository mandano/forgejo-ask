import type LineContentDto from "./LineContentDto";

/** Narrows a stored thread's `content`; anything malformed counts as no content. */
export default class LineContentGuard {
  public check(value: unknown): LineContentDto | undefined {
    if (typeof value !== "object" || value === null || !("text" in value) || typeof value.text !== "string") {
      return undefined;
    }

    const before = "before" in value ? this.strings(value.before) : undefined;
    const after = "after" in value ? this.strings(value.after) : undefined;
    if (before === undefined || after === undefined) {
      return undefined;
    }

    return { text: value.text, before, after };
  }

  private strings(value: unknown): string[] | undefined {
    if (!Array.isArray(value)) {
      return undefined;
    }

    const strings: string[] = [];
    for (const entry of value) {
      if (typeof entry !== "string") {
        return undefined;
      }
      strings.push(entry);
    }

    return strings;
  }
}
