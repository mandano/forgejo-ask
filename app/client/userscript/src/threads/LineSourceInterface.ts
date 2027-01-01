import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";

/**
 * The lines of one side of a file as the page's version has them, by line number: the lines a diff
 * shows, or every line of a viewed file. Nothing when that version doesn't have the file. Rejects when
 * the lines can't be loaded, so a failed load never looks like a deleted file.
 */
export default interface LineSourceInterface {
  lines(filePath: string, side: LineAnchorDto["side"]): Promise<Map<number, string> | undefined>;
}
