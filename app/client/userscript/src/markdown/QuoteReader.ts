import type BlockReadDto from "./BlockReadDto";
import type BlockReaderInterface from "./BlockReaderInterface";
import type MarkdownParserInterface from "./MarkdownParserInterface";

/** A block quote: consecutive lines starting with `>`. Its content is Markdown again. */
export default class QuoteReader implements BlockReaderInterface {
  private static readonly MARKER = /^ {0,3}> ?/;

  public starts(lines: string[], index: number): boolean {
    const line = lines[index] ?? "";
    return QuoteReader.MARKER.test(line);
  }

  public read(lines: string[], start: number, parser: MarkdownParserInterface): BlockReadDto {
    const inner: string[] = [];
    let index = start;
    while (index < lines.length && this.starts(lines, index)) {
      const line = lines[index] ?? "";
      const content = line.replace(QuoteReader.MARKER, "");
      inner.push(content);
      index += 1;
    }

    const blocks = parser.parse(inner);
    return { block: { kind: "quote", blocks }, next: index };
  }
}
