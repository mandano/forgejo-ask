import type BlockReadDto from "./BlockReadDto";
import type BlockReaderInterface from "./BlockReaderInterface";
import LineIndent from "./LineIndent";

/** A fenced code block (```` ``` ```` or `~~~`). A fence without its closing line runs to the end. */
export default class FenceReader implements BlockReaderInterface {
  private static readonly OPENING = /^( {0,3})(`{3,}(?=[^`]*$)|~{3,})/;

  public starts(lines: string[], index: number): boolean {
    const line = lines[index] ?? "";
    return FenceReader.OPENING.test(line);
  }

  public read(lines: string[], start: number): BlockReadDto {
    const opening = FenceReader.OPENING.exec(lines[start] ?? "");
    const indent = opening === null ? "" : (opening[1] ?? "");
    const fence = opening === null ? "```" : (opening[2] ?? "```");
    const content: string[] = [];
    let index = start + 1;
    while (index < lines.length && !this.closes(lines[index] ?? "", fence)) {
      const line = lines[index] ?? "";
      const dedented = LineIndent.strip(line, indent.length);
      content.push(dedented);
      index += 1;
    }

    const next = index < lines.length ? index + 1 : index;
    return { block: { kind: "code", text: content.join("\n") }, next };
  }

  private closes(line: string, fence: string): boolean {
    const trimmed = line.trim();
    const marker = fence.charAt(0);
    return LineIndent.width(line) <= 3 && trimmed.length >= fence.length && trimmed === marker.repeat(trimmed.length);
  }
}
