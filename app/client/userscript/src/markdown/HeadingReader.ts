import type BlockReadDto from "./BlockReadDto";
import type BlockReaderInterface from "./BlockReaderInterface";

/** An ATX heading (`# Title` to `###### Title`). */
export default class HeadingReader implements BlockReaderInterface {
  private static readonly HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*))?$/;

  public starts(lines: string[], index: number): boolean {
    const line = lines[index] ?? "";
    return HeadingReader.HEADING.test(line);
  }

  public read(lines: string[], start: number): BlockReadDto {
    const match = HeadingReader.HEADING.exec(lines[start] ?? "");
    const level = match === null ? 1 : (match[1] ?? "#").length;
    const raw = match === null ? "" : (match[2] ?? "");
    const text = raw.replace(/(?:^|[ \t]+)#+[ \t]*$/, "").trim();
    return { block: { kind: "heading", level, text }, next: start + 1 };
  }
}
