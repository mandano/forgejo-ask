import type BlockReadDto from "./BlockReadDto";
import type BlockReaderInterface from "./BlockReaderInterface";
import type TableRowSplitter from "./TableRowSplitter";

/** A GFM table: a header line with pipes, a `---|---` line, then rows until a line without a pipe. */
export default class TableReader implements BlockReaderInterface {
  private static readonly SEPARATOR = /^[ \t]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

  public constructor(private readonly _splitter: TableRowSplitter) {}

  public starts(lines: string[], index: number): boolean {
    const header = lines[index] ?? "";
    const separator = lines[index + 1] ?? "";
    return header.includes("|") && separator.includes("|") && TableReader.SEPARATOR.test(separator);
  }

  public read(lines: string[], start: number): BlockReadDto {
    const header = this._splitter.split(lines[start] ?? "");
    const rows: string[][] = [];
    let index = start + 2;
    while (index < lines.length && this.isRow(lines[index] ?? "")) {
      const cells = this._splitter.split(lines[index] ?? "");
      const row = this.fit(cells, header.length);
      rows.push(row);
      index += 1;
    }

    return { block: { kind: "table", header, rows }, next: index };
  }

  private isRow(line: string): boolean {
    return line.trim() !== "" && line.includes("|");
  }

  /** Pads or cuts a row to the header's number of columns. */
  private fit(cells: string[], columns: number): string[] {
    const row = cells.slice(0, columns);
    while (row.length < columns) {
      row.push("");
    }

    return row;
  }
}
