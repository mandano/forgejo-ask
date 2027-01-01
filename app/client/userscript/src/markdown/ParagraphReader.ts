import type BlockReadDto from "./BlockReadDto";
import type BlockReaderInterface from "./BlockReaderInterface";

/** Consecutive text lines up to a blank line or a line that starts another block. Line breaks are kept. */
export default class ParagraphReader implements BlockReaderInterface {
  public constructor(private readonly _interrupters: BlockReaderInterface[]) {}

  public starts(): boolean {
    return true;
  }

  public read(lines: string[], start: number): BlockReadDto {
    const text: string[] = [(lines[start] ?? "").trim()];
    let index = start + 1;
    while (index < lines.length && this.continues(lines, index)) {
      const line = lines[index] ?? "";
      text.push(line.trim());
      index += 1;
    }

    return { block: { kind: "paragraph", text: text.join("\n") }, next: index };
  }

  private continues(lines: string[], index: number): boolean {
    const line = lines[index] ?? "";
    return line.trim() !== "" && !this._interrupters.some((reader) => reader.starts(lines, index));
  }
}
