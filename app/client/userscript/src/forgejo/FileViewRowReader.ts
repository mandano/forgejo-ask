import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type AskTargetDto from "../request/AskTargetDto";
import ForgejoSelectors from "./ForgejoSelectors";
import type RowReaderInterface from "./RowReaderInterface";

/**
 * Reads the line number of a file view's code cell. A file view shows one file at one commit, so
 * every line is on the `right` side. Its file can be asked about when it shows code or rendered
 * markup, not when it is an image or a binary.
 */
export default class FileViewRowReader implements RowReaderInterface {
  public constructor(private readonly _path: string) {}

  public lineTarget(cell: Element): AskTargetDto | undefined {
    const row = cell.closest(ForgejoSelectors.FILE_VIEW_ROW);
    const numberElement = row?.querySelector(ForgejoSelectors.FILE_VIEW_LINE_NUMBER);
    const raw = numberElement?.getAttribute(ForgejoSelectors.FILE_VIEW_LINE_NUMBER_ATTRIBUTE) ?? "";
    const number = Number(raw);
    if (raw === "" || !Number.isInteger(number) || number <= 0) {
      return undefined;
    }

    const line: LineAnchorDto = { side: "right", number };
    return { filePath: this._path, line };
  }

  public fileTarget(fileBox: Element): AskTargetDto | undefined {
    return fileBox.querySelector(ForgejoSelectors.FILE_VIEW_TEXT) === null ? undefined : { filePath: this._path };
  }
}
