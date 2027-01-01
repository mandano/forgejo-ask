/**
 * The texts of `store-listing.md`. Each is the first fenced block below its `## ` heading, so the
 * file stays readable and the texts can still be pasted by hand.
 */
export default class StoreListing {
  private static readonly HEADING = "## ";
  private static readonly FENCE = "```";

  public constructor(private readonly _markdown: string) {}

  public section(heading: string): string {
    const lines = this._markdown.split("\n");
    const start = lines.indexOf(`${StoreListing.HEADING}${heading}`);
    if (start === -1) {
      throw new Error(`The store listing has no section "${heading}"`);
    }

    const rest = lines.slice(start + 1);
    const next = rest.findIndex((line) => this.isHeading(line));
    const body = next === -1 ? rest : rest.slice(0, next);
    const open = body.findIndex((line) => this.isFence(line));
    const text = body.slice(open + 1);
    const close = text.indexOf(StoreListing.FENCE);
    if (open === -1 || close === -1) {
      throw new Error(`The store listing's section "${heading}" has no text block`);
    }

    const block = text.slice(0, close);
    return block.join("\n");
  }

  private isHeading(line: string): boolean {
    return line.startsWith(StoreListing.HEADING);
  }

  private isFence(line: string): boolean {
    return line.startsWith(StoreListing.FENCE);
  }
}
