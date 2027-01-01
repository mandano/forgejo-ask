import type BlockReaderInterface from "./BlockReaderInterface";
import type MarkdownBlockDto from "./MarkdownBlockDto";
import type MarkdownParserInterface from "./MarkdownParserInterface";

/**
 * Splits Markdown into blocks. Each reader handles one kind of block; a line no reader claims
 * starts a paragraph. Unclosed blocks (a code fence while the answer still streams) end with the text.
 */
export default class MarkdownParser implements MarkdownParserInterface {
  public constructor(
    private readonly _readers: BlockReaderInterface[],
    private readonly _paragraphs: BlockReaderInterface,
  ) {}

  public parseText(text: string): MarkdownBlockDto[] {
    const lines = text.split(/\r?\n/);
    return this.parse(lines);
  }

  public parse(lines: string[]): MarkdownBlockDto[] {
    const blocks: MarkdownBlockDto[] = [];
    let index = 0;
    while (index < lines.length) {
      const line = lines[index] ?? "";
      if (line.trim() === "") {
        index += 1;
        continue;
      }

      const reader = this.readerAt(lines, index);
      const result = reader.read(lines, index, this);
      blocks.push(result.block);
      index = Math.max(result.next, index + 1);
    }

    return blocks;
  }

  private readerAt(lines: string[], index: number): BlockReaderInterface {
    const reader = this._readers.find((candidate) => candidate.starts(lines, index));
    return reader ?? this._paragraphs;
  }
}
