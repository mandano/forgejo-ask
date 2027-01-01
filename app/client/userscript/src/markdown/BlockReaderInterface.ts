import type BlockReadDto from "./BlockReadDto";
import type MarkdownParserInterface from "./MarkdownParserInterface";

/** Reads one kind of Markdown block. `read` is only called where `starts` is true. */
export default interface BlockReaderInterface {
  starts(lines: string[], index: number): boolean;
  /** The parser reads nested blocks, such as the content of a list item or a quote. */
  read(lines: string[], start: number, parser: MarkdownParserInterface): BlockReadDto;
}
