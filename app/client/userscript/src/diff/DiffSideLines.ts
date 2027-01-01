import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type DiffFileDto from "./DiffFileDto";

/**
 * The lines of one side of a file that the diff shows, by line number: context and deleted lines
 * for `left`, context and added lines for `right`. Lines outside every hunk are missing.
 */
export default class DiffSideLines {
  private static readonly CONTEXT = " ";

  public of(file: DiffFileDto, side: LineAnchorDto["side"]): Map<number, string> {
    const marker = side === "left" ? "-" : "+";
    const lines = new Map<number, string>();
    for (const hunk of file.hunks) {
      let number = side === "left" ? hunk.oldStart : hunk.newStart;
      const rows = hunk.text.split("\n").slice(1);
      for (const row of rows) {
        const rowMarker = row.charAt(0);
        if (rowMarker === DiffSideLines.CONTEXT || rowMarker === marker) {
          lines.set(number, row.slice(1));
          number++;
        }
      }
    }

    return lines;
  }
}
