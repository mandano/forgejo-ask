import type BlockReadDto from "./BlockReadDto";
import type BlockReaderInterface from "./BlockReaderInterface";
import LineIndent from "./LineIndent";
import type ListMarkerDto from "./ListMarkerDto";
import type ListMarkerReader from "./ListMarkerReader";
import type MarkdownBlockDto from "./MarkdownBlockDto";
import type MarkdownParserInterface from "./MarkdownParserInterface";

/**
 * A bullet or numbered list. Lines indented past the first marker belong to the current item,
 * and the item's lines are Markdown again, so nested lists and code blocks work.
 */
export default class ListReader implements BlockReaderInterface {
  public constructor(private readonly _markers: ListMarkerReader) {}

  public starts(lines: string[], index: number): boolean {
    const line = lines[index] ?? "";
    return this._markers.read(line) !== undefined;
  }

  public read(lines: string[], start: number, parser: MarkdownParserInterface): BlockReadDto {
    const first = this._markers.read(lines[start] ?? "") ?? { indent: 0, ordered: false, number: 1, width: 0 };
    const items: string[][] = [];
    let width = first.width;
    let index = start;
    while (index < lines.length && this.belongs(lines, index, first)) {
      const line = lines[index] ?? "";
      const marker = this.siblingMarker(line, first);
      if (marker === undefined) {
        const content = LineIndent.strip(line, width);
        items[items.length - 1]?.push(content);
      } else {
        width = marker.width;
        items.push([line.slice(width)]);
      }
      index += 1;
    }

    const parsed: MarkdownBlockDto[][] = items.map((item) => parser.parse(item));
    return { block: { kind: "list", ordered: first.ordered, start: first.number, items: parsed }, next: index };
  }

  /** A line continues the list if it is a sibling item, indented content, or a blank line before either. */
  private belongs(lines: string[], index: number, first: ListMarkerDto): boolean {
    const line = lines[index] ?? "";
    if (line.trim() !== "") {
      return this.continues(line, first);
    }

    const next = this.nextFilledLine(lines, index);
    return next !== undefined && this.continues(next, first);
  }

  private nextFilledLine(lines: string[], index: number): string | undefined {
    for (let position = index + 1; position < lines.length; position += 1) {
      const line = lines[position] ?? "";
      if (line.trim() !== "") {
        return line;
      }
    }

    return undefined;
  }

  private continues(line: string, first: ListMarkerDto): boolean {
    const marker = this._markers.read(line);
    if (marker !== undefined && marker.indent <= first.indent + 1) {
      return marker.ordered === first.ordered;
    }

    return LineIndent.width(line) > first.indent;
  }

  private siblingMarker(line: string, first: ListMarkerDto): ListMarkerDto | undefined {
    const marker = this._markers.read(line);
    return marker !== undefined && marker.indent <= first.indent + 1 ? marker : undefined;
  }
}
