/**
 * A userscript `@match` pattern as a regular expression over the whole URL. As in Violentmonkey and
 * Tampermonkey, `*` matches any characters (`/` included) and everything else matches itself.
 */
export default class MatchPattern {
  public toRegExpSource(pattern: string): string {
    const parts = pattern.split("*");
    const escaped = parts.map((part) => this.escape(part));
    return `^${escaped.join(".*")}$`;
  }

  public matches(pattern: string, url: string): boolean {
    const source = this.toRegExpSource(pattern);
    const expression = new RegExp(source);
    return expression.test(url);
  }

  private escape(text: string): string {
    return text.replace(/[.+?^${}()|[\]\\/]/g, "\\$&");
  }
}
