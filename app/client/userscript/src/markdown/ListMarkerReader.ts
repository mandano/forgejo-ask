import type ListMarkerDto from "./ListMarkerDto";

/** Recognises the marker at the start of a list item line. */
export default class ListMarkerReader {
  private static readonly MARKER = /^( {0,3})(?:([-*+])|(\d{1,9})[.)])(?:[ \t]+|$)/;

  public read(line: string): ListMarkerDto | undefined {
    const match = ListMarkerReader.MARKER.exec(line);
    if (match === null) {
      return undefined;
    }

    const indent = (match[1] ?? "").length;
    const digits = match[3];
    const number = digits === undefined ? 1 : Number.parseInt(digits, 10);
    return { indent, ordered: digits !== undefined, number, width: match[0].length };
  }
}
