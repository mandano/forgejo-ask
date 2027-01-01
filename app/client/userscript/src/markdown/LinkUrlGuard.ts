/**
 * Lets only absolute `http`, `https` and `mailto` links through, so an answer can't create a
 * `javascript:` link or one relative to the Forgejo page.
 */
export default class LinkUrlGuard {
  private static readonly PROTOCOLS = ["http:", "https:", "mailto:"];

  /** The normalised URL, or `undefined` for one that must stay text. */
  public check(url: string): string | undefined {
    if (!URL.canParse(url)) {
      return undefined;
    }

    const parsed = new URL(url);
    return LinkUrlGuard.PROTOCOLS.includes(parsed.protocol) ? parsed.href : undefined;
  }
}
