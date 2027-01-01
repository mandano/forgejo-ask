/** Splits a table line into its cells. `\|` stays in the cell, as do pipes inside a code span. */
export default class TableRowSplitter {
  public split(line: string): string[] {
    const trimmed = line.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "");
    const cells: string[] = [];
    let cell = "";
    let inCode = false;
    for (let index = 0; index < trimmed.length; index += 1) {
      const character = trimmed.charAt(index);
      if (character === "\\" && trimmed.charAt(index + 1) === "|") {
        cell += "|";
        index += 1;
      } else if (character === "|" && !inCode) {
        cells.push(cell.trim());
        cell = "";
      } else {
        inCode = character === "`" ? !inCode : inCode;
        cell += character;
      }
    }

    cells.push(cell.trim());
    return cells;
  }
}
