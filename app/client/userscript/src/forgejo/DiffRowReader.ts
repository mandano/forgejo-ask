import type LineAnchorDto from "@forgejo-ask/shared/LineAnchorDto";
import type AskTargetDto from "../request/AskTargetDto";
import ForgejoSelectors from "./ForgejoSelectors";
import type RowReaderInterface from "./RowReaderInterface";

/**
 * Reads file path, side and line number for a code cell. Doesn't depend on Forgejo's "+"
 * comment button, which only signed-in users get.
 */
export default class DiffRowReader implements RowReaderInterface {
  public lineTarget(cell: Element): AskTargetDto | undefined {
    const row = cell.closest(ForgejoSelectors.ROW);
    if (row === null || row.getAttribute(ForgejoSelectors.ROW_TYPE_ATTRIBUTE) === ForgejoSelectors.ROW_TYPE_HUNK_HEADER) {
      return undefined;
    }

    const filePath = this.filePath(cell);
    if (filePath === undefined) {
      return undefined;
    }

    const side = this.side(cell, row);
    const number = this.lineNumber(row, side);
    if (number === undefined) {
      return undefined;
    }

    const line: LineAnchorDto = { side, number };
    return { filePath, line };
  }

  public fileTarget(fileBox: Element): AskTargetDto | undefined {
    const filePath = this.nameOf(fileBox);
    return filePath === undefined ? undefined : { filePath };
  }

  private filePath(cell: Element): string | undefined {
    const fileBox = cell.closest(ForgejoSelectors.FILE_BOX);
    return fileBox === null ? undefined : this.nameOf(fileBox);
  }

  private nameOf(fileBox: Element): string | undefined {
    const newName = fileBox.getAttribute(ForgejoSelectors.FILE_NEW_NAME_ATTRIBUTE) ?? "";
    if (newName !== "") {
      return newName;
    }

    const oldName = fileBox.getAttribute(ForgejoSelectors.FILE_OLD_NAME_ATTRIBUTE) ?? "";
    return oldName === "" ? undefined : oldName;
  }

  private side(cell: Element, row: Element): LineAnchorDto["side"] {
    if (cell.classList.contains(ForgejoSelectors.CODE_CELL_OLD_CLASS)) {
      return "left";
    }

    if (cell.classList.contains(ForgejoSelectors.CODE_CELL_NEW_CLASS)) {
      return "right";
    }

    const type = row.getAttribute(ForgejoSelectors.ROW_TYPE_ATTRIBUTE);
    return type === ForgejoSelectors.ROW_TYPE_DELETED ? "left" : "right";
  }

  private lineNumber(row: Element, side: LineAnchorDto["side"]): number | undefined {
    const selector = side === "left" ? ForgejoSelectors.OLD_LINE_NUMBER_CELL : ForgejoSelectors.NEW_LINE_NUMBER_CELL;
    const numberCell = row.querySelector(selector);
    const raw = numberCell?.getAttribute(ForgejoSelectors.LINE_NUMBER_ATTRIBUTE) ?? "";
    const number = Number(raw);
    return raw !== "" && Number.isInteger(number) && number > 0 ? number : undefined;
  }
}
