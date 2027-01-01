import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type DiffFileDto from "./DiffFileDto";

/**
 * Finds the hunk that contains a line, taken from the `.diff` rather than the DOM,
 * because expanded context rows break the DOM hunks apart.
 */
export default class HunkLocator {
  public find(file: DiffFileDto, line: LineAnchorDto): string {
    for (const hunk of file.hunks) {
      const start = line.side === "left" ? hunk.oldStart : hunk.newStart;
      const count = line.side === "left" ? hunk.oldCount : hunk.newCount;
      if (line.number >= start && line.number < start + count) {
        return hunk.text;
      }
    }

    // Lines of expanded context are outside every hunk.
    return "";
  }
}
