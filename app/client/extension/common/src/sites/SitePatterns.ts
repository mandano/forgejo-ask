/**
 * The match patterns of a site. They leave the port out: Firefox ignores a pattern that has one, and
 * without one a pattern covers every port. `ContentStart` compares the whole origin instead.
 */
export default class SitePatterns {
  /** The pages with Ask buttons. A file view (`/src/…`) also matches folder pages, where nothing is added. */
  private static readonly PAGES: readonly string[] = ["/*/*/pulls/*/files*", "/*/*/pulls/*/commits/*", "/*/*/commit/*", "/*/*/src/*"];

  public permission(origin: string): string {
    const host = this.host(origin);
    return `${host}/*`;
  }

  public pages(origin: string): string[] {
    const host = this.host(origin);
    return SitePatterns.PAGES.map((page) => `${host}${page}`);
  }

  private host(origin: string): string {
    const { protocol, hostname } = new URL(origin);
    return `${protocol}//${hostname}`;
  }
}
